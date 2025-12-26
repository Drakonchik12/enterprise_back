import express from "express";
import {
  createNews,
  getAllNews,
  getNewsById,
  updateNews,
  patchNews,
  deleteNews,
  getNewsStatistics
} from "../controllers/news.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// Публичные маршруты
router.get("/", getAllNews);
router.get("/:id", getNewsById);

// Только админ
router.post("/", authMiddleware, createNews);
router.put("/:id", authMiddleware, updateNews);
router.patch("/:id", authMiddleware, patchNews);
router.delete("/:id", authMiddleware, deleteNews);
router.get("/admin/statistics", authMiddleware, getNewsStatistics);

export default router;
