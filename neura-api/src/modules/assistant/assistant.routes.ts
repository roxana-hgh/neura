import { Router } from "express";
import * as assistant from "@/modules/assistant/assistant.controller";
import { assistantBurstLimiter, assistantDailyLimiter } from "@/middleware/rate-limit";

// Mounted at /api/assistant (behind requireAuth).
const router = Router();

// these spend model tokens: limited per user, per minute and per day
const limits = [assistantBurstLimiter, assistantDailyLimiter];
router.post("/", ...limits, assistant.postBriefing);
router.post("/stream", ...limits, assistant.postStream);
router.post("/capture", ...limits, assistant.postCapture);
router.post("/runs/:id/cancel", assistant.cancelRun);

router.get("/conversations", assistant.listConversations);
router.get("/conversations/:id", assistant.getConversation);
router.delete("/conversations/:id", assistant.deleteConversation);
router.put("/conversations/:id/excluded", assistant.setExcluded);
router.put("/messages/:id/capture", assistant.setCapture);
router.post("/messages/:id/actions/:index/undo", assistant.undoAction);

// approving runs the stored operations; no model is involved
router.post("/proposals/:id/approve", assistant.approve);
router.post("/proposals/:id/reject", assistant.reject);
router.patch("/proposals/:id/operations/:opId", assistant.editOperation);
router.post("/proposals/:id/operations/:opId/undo", assistant.undoOperation);

export default router;
