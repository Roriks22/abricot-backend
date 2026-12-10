import prisma from "../lib/prisma.js";
import { publicUserSelect } from "../utils/selects.js";
import { getTaskAssignees, getTaskComments } from "../utils/taskRelations.js";
import {
  sendSuccess,
  sendError,
  sendValidationError,
} from "../utils/response.js";
import {
  validateCreateTaskData,
  validateUpdateTaskData,
} from "../utils/validation.js";

/*
 * Toutes les routes de ce contrôleur passent par authenticateToken puis
 * requireProjectAccess : req.user et req.projectAccess sont donc toujours définis
 * et l'utilisateur est membre du projet :id.
 *
 * Règles métier à respecter : voir le README (section "Droits d'accès").
 */

/** GET /projects/:id/tasks */
export const getTasks = async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { projectId: req.params.id },
    include: {
      creator: { select: publicUserSelect },
      project: { select: { id: true, name: true } },
      // assignees et comments sont inclus pour éviter des requêtes supplémentaires à la base de données
      assignees: {
        orderBy: { assignedAt: "asc" },
        include: {
          user: { select: publicUserSelect },
        },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: publicUserSelect },
        },
      },
    },
  });

  // Ordre métier des priorités
  const priorityOrder = {
    URGENT: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  tasks.sort((a, b) => {
    const priorityDifference =
      (priorityOrder[b.priority] ?? 0) - (priorityOrder[a.priority] ?? 0);

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    // Les tâches sans date d'échéance sont placées à la fin
    if (a.dueDate === null && b.dueDate === null) return 0;
    if (a.dueDate === null) return 1;
    if (b.dueDate === null) return -1;

    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  sendSuccess(res, "Tâches récupérées avec succès", { tasks });
};

/** GET /projects/:id/tasks/:taskId */
export const getTask = async (req, res) => {
  // findFirst plutôt que findUnique car on veut vérifier que la tâche appartient bien au projet :id
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    include: {
      creator: { select: publicUserSelect },
      project: { select: { id: true, name: true } },
    },
  });

  if (!task) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  const assignees = await getTaskAssignees(task.id);
  const comments = await getTaskComments(task.id);

  sendSuccess(res, "Tâche récupérée avec succès", {
    task: { ...task, assignees, comments },
  });
};

/**
 * POST /projects/:id/tasks
 *
 * TODO (étudiant) :
 * - valider le corps de la requête (voir validateCreateTaskData dans utils/validation.js) ;
 * - vérifier que les utilisateurs de assigneeIds sont membres du projet (propriétaire inclus),
 *   sinon répondre 400 INVALID_ASSIGNEES ;
 * - créer la tâche ET ses assignations de manière atomique ;
 * - répondre 201 avec { task } (créateur, projet, assignations et commentaires inclus).
 */
export const createTask = async (req, res) => {
  const {
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds = [],
  } = req.body;

  // Vérification des données reçues
  const errors = validateCreateTaskData({
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds,
  });
  if (errors.length > 0) {
    sendValidationError(res, "Données de création de tâche invalides", errors);
    return;
  }

  // Vérifier que les utilisateurs assignés appartiennent au projet
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
    select: {
      ownerId: true,
      members: {
        select: {
          userId: true,
        },
      },
    },
  });

  if (!project) {
    sendError(res, "Projet non trouvé", "PROJECT_NOT_FOUND", 404);
    return;
  }
  const allowedUserIds = [
    project.ownerId,
    ...project.members.map((member) => member.userId),
  ];
  const invalidAssignees = assigneeIds.some(
    (userId) => !allowedUserIds.includes(userId),
  );
  if (invalidAssignees) {
    sendError(
      res,
      "Un ou plusieurs utilisateurs assignés ne sont pas membres du projet",
      "INVALID_ASSIGNEES",
      400,
    );
    return;
  }
  // Création de la tâche et de ses assignations dans une transaction
  const task = await prisma.$transaction(async (tx) => {
    return tx.task.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        status,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId: req.params.id,
        creatorId: req.user.id,

        // Création des assignations liées à la tâche
        assignees: {
          create: [...new Set(assigneeIds)].map((userId) => ({
            userId,
          })),
        },
      },
      include: {
        creator: {
          select: publicUserSelect,
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        assignees: {
          orderBy: { assignedAt: "asc" },
          include: {
            user: {
              select: publicUserSelect,
            },
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          include: {
            author: {
              select: publicUserSelect,
            },
          },
        },
      },
    });
  });
  sendSuccess(res, "Tâche créée avec succès", { task }, 201);
};

/**
 * PUT /projects/:id/tasks/:taskId  (mise à jour partielle)
 *
 * TODO (étudiant) :
 * - valider le corps de la requête (voir validateUpdateTaskData) ;
 * - répondre 404 TASK_NOT_FOUND si la tâche n'appartient pas au projet :id ;
 * - si assigneeIds est fourni, il remplace la liste des assignations existantes ;
 * - répondre 200 avec { task }.
 */
export const updateTask = async (req, res) => {
  const { title, description, status, priority, dueDate, assigneeIds } =
    req.body;

  // Vérification des données reçues
  const errors = validateUpdateTaskData({
    title,
    description,
    status,
    priority,
    dueDate,
    assigneeIds,
  });

  if (errors.length > 0) {
    sendValidationError(res, "Données de mise à jour invalides", errors);
    return;
  }

  // Vérifier que la tâche appartient bien au projet
  const existingTask = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
  });

  if (!existingTask) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Vérifier les assignations uniquement si assigneeIds est fourni
  if (assigneeIds !== undefined) {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      select: {
        ownerId: true,
        members: {
          select: {
            userId: true,
          },
        },
      },
    });
    const allowedUserIds = [
      project.ownerId,
      ...project.members.map((member) => member.userId),
    ];
    const invalidAssignees = assigneeIds.some(
      (userId) => !allowedUserIds.includes(userId),
    );

    if (invalidAssignees) {
      sendError(
        res,
        "Un ou plusieurs utilisateurs assignés ne sont pas membres du projet",
        "INVALID_ASSIGNEES",
        400,
      );
      return;
    }
  }

  // Préparer uniquement les champs transmis dans la requête
  const data = {};

  if (title !== undefined) data.title = title.trim();
  if (description !== undefined) {
    data.description = description?.trim() || null;
  }
  if (status !== undefined) data.status = status;
  if (priority !== undefined) data.priority = priority;
  if (dueDate !== undefined) {
    data.dueDate = dueDate ? new Date(dueDate) : null;
  }

  // Mettre à jour la tâche et ses assignations dans une transaction
  const task = await prisma.$transaction(async (tx) => {
    if (assigneeIds !== undefined) {
      // Supprimer les anciennes assignations
      await tx.taskAssignee.deleteMany({
        where: {
          taskId: existingTask.id,
        },
      });
      // Ajouter les nouvelles assignations
      data.assignees = {
        create: [...new Set(assigneeIds)].map((userId) => ({
          userId,
        })),
      };
    }
    return tx.task.update({
      where: {
        id: existingTask.id,
      },
      data,
      include: {
        creator: {
          select: publicUserSelect,
        },
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        assignees: {
          orderBy: { assignedAt: "asc" },
          include: {
            user: {
              select: publicUserSelect,
            },
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          include: {
            author: {
              select: publicUserSelect,
            },
          },
        },
      },
    });
  });
  sendSuccess(res, "Tâche mise à jour avec succès", { task });
};
/**
 * DELETE /projects/:id/tasks/:taskId
 *
 * TODO (étudiant) :
 * - répondre 404 TASK_NOT_FOUND si la tâche n'appartient pas au projet :id ;
 * - supprimer la tâche (assignations et commentaires sont supprimés en cascade).
 */
export const deleteTask = async (req, res) => {
  // Vérifier que la tâche appartient bien au projet
  const existingTask = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
  });

  if (!existingTask) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Supprimer la tâche : les assignations et commentaires
  // Seront supprimés automatiquement grâce aux relations en cascade
  await prisma.task.delete({
    where: {
      id: existingTask.id,
    },
  });
  sendSuccess(res, "Tâche supprimée avec succès");
};
