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
router.post("/", createTask);
router.put("/:taskId", updateTask);
router.delete("/:taskId", deleteTask);

router.use("/:taskId/comments", commentRoutes);

export default router;
