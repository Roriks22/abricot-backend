import { Router } from "express";
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} from "../controllers/taskController.js";
import commentRoutes from "./commentRoutes.js";

// mergeParams : donne accès au paramètre :id défini dans projectRoutes
const router = Router({ mergeParams: true });

/**
 * @openapi
 * /projects/{id}/tasks:
 *   get:
 *     summary: Récupérer les tâches d'un projet
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *     responses:
 *       200:
 *         description: Liste des tâches avec leurs créateurs, assignations et commentaires
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         tasks:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Task'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/ProjectNotFound' }
 *
 * /projects/{id}/tasks/{taskId}:
 *   get:
 *     summary: Récupérer le détail d'une tâche
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     responses:
 *       200:
 *         description: Tâche avec son créateur, ses assignations et ses commentaires
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         task:
 *                           $ref: '#/components/schemas/Task'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Projet ou tâche introuvable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

router.get("/", getTasks);
router.get("/:taskId", getTask);

// TODO (étudiant) : documenter ces routes (annotations @openapi, voir les autres fichiers de routes)
/**
 * @openapi
 * /projects/{id}/tasks:
 *   post:
 *     summary: Créer une tâche dans un projet
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: Première tâche
 *               description:
 *                 type: string
 *                 example: Description de la tâche
 *               status:
 *                 type: string
 *                 enum: [TODO, IN_PROGRESS, DONE, CANCELLED]
 *               priority:
 *                 type: string
 *                 enum: [LOW, MEDIUM, HIGH, URGENT]
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *               assigneeIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Tâche créée avec succès
 *       400:
 *         description: Données invalides ou utilisateurs assignés non membres du projet
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/ProjectNotFound'
 */
router.post("/", createTask);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}:
 *   put:
 *     summary: Modifier une tâche
 *     tags: [Tâches]
 *     parameters:
 *       - $ref: '#/components/parameters/ProjectId'
 *       - $ref: '#/components/parameters/TaskId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Nouvelle tâche
 *               description:
 *                 type: string
 *                 example: Description mise à jour
 *               status:
 *                 type: string
 *                 enum: [TODO, IN_PROGRESS, DONE, CANCELLED]
 *               priority:
 *                 type: string
 *                 enum: [LOW, MEDIUM, HIGH, URGENT]
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               assigneeIds:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Tâche mise à jour avec succès
 *       400:
 *         description: Données invalides ou utilisateurs assignés non membres du projet
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         description: Projet ou tâche introuvable
 */
router.put("/:taskId", updateTask);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}:
 *   delete:
 *     summary: Supprimer une tâche d'un projet
 *     tags: [Tasks]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la tâche à supprimer
 *     responses:
 *       200:
 *         description: Tâche supprimée avec succès
 *       401:
 *         description: Non autorisé
 *       403:
 *         description: Accès refusé au projet
 *       404:
 *         description: Projet ou tâche non trouvé
 */
router.delete("/:taskId", deleteTask);

router.use("/:taskId/comments", commentRoutes);

export default router;
