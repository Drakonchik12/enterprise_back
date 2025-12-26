import express from "express";
import {
  getTenders,
  createTenderLink,
  getTenderLink,
  updateTenderLink,
  deleteTenderLink,
  getTenderByRequestId,
  getAiEstimate
} from "../controllers/tenders.controller.js";

const router = express.Router();

router.get("/", getTenders);

router.post("/tender-link", createTenderLink);

router.get("/tender-link/:id", getTenderLink);

router.put("/tender-link/:id", updateTenderLink);

router.delete("/tender-link/:id", deleteTenderLink);

router.get("/by-request/:requestId", getTenderByRequestId);

router.post("/ai/estimate", getAiEstimate);
export default router;
