import express from "express";
import { createRequest, getMyRequests, getAllRequests, updateRequest, updateRequestStatus, 
    getRequestsByStatus, deleteRequestById, getRequestStatistics } from "../controllers/request.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";



const router = express.Router();

router.post("/requests", authMiddleware, createRequest);
router.get("/my", authMiddleware, getMyRequests);
router.get("/all", authMiddleware, getAllRequests);
router.put("/requests/:id", authMiddleware, updateRequest);
router.patch("/requests/:id/status", authMiddleware, updateRequestStatus);
router.get("/requests/status/:status", authMiddleware, getRequestsByStatus);
router.delete("/requests/:id", authMiddleware, deleteRequestById);
router.get("/admin/statistics", authMiddleware, getRequestStatistics);


export default router;