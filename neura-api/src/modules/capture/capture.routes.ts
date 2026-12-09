import { Router } from "express";
import * as capture from "@/modules/capture/capture.controller";
import { assistantBurstLimiter, assistantDailyLimiter } from "@/middleware/rate-limit";

// Mounted at /api/capture (behind requireAuth).
const router = Router();

// parse spends Groq tokens, so it shares the assistant's per-user limits; commit makes no AI call
router.post("/parse", assistantBurstLimiter, assistantDailyLimiter, capture.parseCapture);
router.post("/commit", capture.commitCapture);

export default router;
