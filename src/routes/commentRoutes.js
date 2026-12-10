import { Router } from "express";
import {
  getComments,
  getComment,
  createComment,
  updateComment,
  deleteComment,
} from "../controllers/commentController.js";

// mergeParams : donne accès aux paramètres :id et :taskId des routeurs parents
const router = Router({ mergeParams: true });

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments:
 *   get:
 *     summary: Récupérer les commentaires d'une tâche
 *     tags: [Comments]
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
 *         description: ID de la tâche
 *     responses:
 *       200:
 *         description: Commentaires récupérés avec succès
 *       401:
 *         description: Non autorisé
 *       403:
 *         description: Accès refusé au projet
 *       404:
 *         description: Projet ou tâche non trouvé
 */
router.get("/", getComments);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments:
 *   post:
 *     summary: Ajouter un commentaire à une tâche
 *     tags: [Comments]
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
 *         description: ID de la tâche
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 2000
 *                 example: Première remarque sur cette tâche.
 *     responses:
 *       201:
 *         description: Commentaire créé avec succès
 *       400:
 *         description: Données de validation invalides
 *       401:
 *         description: Non autorisé
 *       403:
 *         description: Accès refusé au projet
 *       404:
 *         description: Projet ou tâche non trouvé
 */
router.post("/", createComment);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments/{commentId}:
 *   get:
 *     summary: Récupérer un commentaire précis
 *     tags: [Comments]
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
 *         description: ID de la tâche
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du commentaire
 *     responses:
 *       200:
 *         description: Commentaire récupéré avec succès
 *       401:
 *         description: Non autorisé
 *       403:
 *         description: Accès refusé au projet
 *       404:
 *         description: Tâche ou commentaire non trouvé
 */
router.get("/:commentId", getComment);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments/{commentId}:
 *   put:
 *     summary: Modifier un commentaire
 *     tags: [Comments]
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
 *         description: ID de la tâche
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du commentaire
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 2000
 *                 example: Commentaire modifié.
 *     responses:
 *       200:
 *         description: Commentaire modifié avec succès
 *       400:
 *         description: Données de validation invalides
 *       401:
 *         description: Non autorisé
 *       403:
 *         description: Seul l'auteur peut modifier le commentaire
 *       404:
 *         description: Projet, tâche ou commentaire non trouvé
 */
router.put("/:commentId", updateComment);

/**
 * @openapi
 * /projects/{id}/tasks/{taskId}/comments/{commentId}:
 *   delete:
 *     summary: Supprimer un commentaire
 *     tags: [Comments]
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
 *         description: ID de la tâche
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du commentaire
 *     responses:
 *       200:
 *         description: Commentaire supprimé avec succès
 *       401:
 *         description: Non autorisé
 *       403:
 *         description: Seul l'auteur ou un administrateur peut supprimer le commentaire
 *       404:
 *         description: Projet, tâche ou commentaire non trouvé
 */
router.delete("/:commentId", deleteComment);

export default router;
