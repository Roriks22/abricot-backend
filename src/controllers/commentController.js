import prisma from "../lib/prisma.js";
import { publicUserSelect } from "../utils/selects.js";
import {
  sendSuccess,
  sendError,
  sendValidationError,
} from "../utils/response.js";
import { validateCommentData } from "../utils/validation.js";
import { isProjectAdmin } from "../utils/permissions.js";

/*
 * Routes protégées par authenticateToken + requireProjectAccess :
 * l'utilisateur est membre du projet :id.
 *
 * Règles métier à respecter :
 * - la tâche :taskId doit appartenir au projet :id (sinon 404 TASK_NOT_FOUND) ;
 * - le commentaire :commentId doit appartenir à la tâche :taskId (sinon 404 COMMENT_NOT_FOUND) ;
 * - tout membre du projet peut lire et ajouter des commentaires ;
 * - seul l'auteur peut modifier son commentaire ;
 * - l'auteur ou un administrateur du projet peut supprimer un commentaire.
 *
 * Validation du contenu : voir validateCommentData dans utils/validation.js.
 */

export const getComments = async (req, res) => {
  // Vérifier que la tâche appartient bien au projet
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: {
      id: true,
    },
  });
  if (!task) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Récupérer les commentaires avec les informations publiques de leur auteur
  const comments = await prisma.comment.findMany({
    where: {
      taskId: task.id,
    },
    orderBy: {
      createdAt: "asc",
    },
    include: {
      author: {
        select: publicUserSelect,
      },
    },
  });
  sendSuccess(res, "Commentaires récupérés avec succès", { comments });
};

export const getComment = async (req, res) => {
  // Vérifier que la tâche appartient bien au projet
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: {
      id: true,
    },
  });

  if (!task) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Récupérer le commentaire uniquement s'il appartient à cette tâche
  const comment = await prisma.comment.findFirst({
    where: {
      id: req.params.commentId,
      taskId: task.id,
    },
    include: {
      author: {
        select: publicUserSelect,
      },
    },
  });

  if (!comment) {
    sendError(res, "Commentaire non trouvé", "COMMENT_NOT_FOUND", 404);
    return;
  }
  sendSuccess(res, "Commentaire récupéré avec succès", { comment });
};

export const createComment = async (req, res) => {
  const { content } = req.body ?? {};

  // Valider le contenu du commentaire
  const errors = validateCommentData({ content });

  if (errors.length > 0) {
    sendValidationError(
      res,
      "Données de création du commentaire invalides",
      errors,
    );
    return;
  }

  // Vérifier que la tâche appartient bien au projet
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: {
      id: true,
    },
  });

  if (!task) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Créer le commentaire avec l'utilisateur connecté comme auteur
  const comment = await prisma.comment.create({
    data: {
      content: content.trim(),
      taskId: task.id,
      authorId: req.user.id,
    },
    include: {
      author: {
        select: publicUserSelect,
      },
    },
  });
  sendSuccess(res, "Commentaire créé avec succès", { comment }, 201);
};

export const updateComment = async (req, res) => {
  const { content } = req.body ?? {};

  // Vérifier le contenu envoyé
  const errors = validateCommentData({ content });

  if (errors.length > 0) {
    sendValidationError(
      res,
      "Données de modification du commentaire invalides",
      errors,
    );
    return;
  }

  // Vérifier que la tâche appartient bien au projet
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: { id: true },
  });

  if (!task) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Vérifier que le commentaire appartient à cette tâche
  const existingComment = await prisma.comment.findFirst({
    where: {
      id: req.params.commentId,
      taskId: task.id,
    },
  });

  if (!existingComment) {
    sendError(res, "Commentaire non trouvé", "COMMENT_NOT_FOUND", 404);
    return;
  }

  // Seul l'auteur peut modifier son commentaire
  if (existingComment.authorId !== req.user.id) {
    sendError(
      res,
      "Vous ne pouvez pas modifier ce commentaire",
      "FORBIDDEN",
      403,
    );
    return;
  }

  // Mettre à jour le commentaire
  const comment = await prisma.comment.update({
    where: { id: existingComment.id },
    data: {
      content: content.trim(),
    },
    include: {
      author: {
        select: publicUserSelect,
      },
    },
  });
  sendSuccess(res, "Commentaire modifié avec succès", { comment });
};

export const deleteComment = async (req, res) => {
  // Vérifier que la tâche appartient bien au projet
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.taskId,
      projectId: req.params.id,
    },
    select: { id: true },
  });

  if (!task) {
    sendError(res, "Tâche non trouvée", "TASK_NOT_FOUND", 404);
    return;
  }

  // Vérifier que le commentaire appartient à cette tâche
  const existingComment = await prisma.comment.findFirst({
    where: {
      id: req.params.commentId,
      taskId: task.id,
    },
  });

  if (!existingComment) {
    sendError(res, "Commentaire non trouvé", "COMMENT_NOT_FOUND", 404);
    return;
  }

  // Seul l'auteur ou administrateur peut supprimer le commentaire
  const isAuthor = existingComment.authorId === req.user.id;
  const isAdmin = isProjectAdmin(req.projectAccess);

  if (!isAuthor && !isAdmin) {
    sendError(
      res,
      "Vous ne pouvez pas supprimer ce commentaire",
      "FORBIDDEN",
      403,
    );
    return;
  }

  // Supprimer le commentaire
  await prisma.comment.delete({
    where: { id: existingComment.id },
  });
  sendSuccess(res, "Commentaire supprimé avec succès");
};
