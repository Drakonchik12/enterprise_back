import express from "express";
import { saveText } from "../controllers/text.controller.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Text
 *   description: Endpoints for saving text
 */

/**
 * @swagger
 * /text:
 *   post:
 *     summary: Save random text in DB
 *     tags: [Text]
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
 *                 example: "Hello world"
 *     responses:
 *       201:
 *         description: Text saved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 text:
 *                   type: object
 */
// src/routes/text.routes.js

router.post("/", saveText);

export default router;
