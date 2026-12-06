import { Router } from "express";
import * as intentions from "@/modules/intentions/intentions.controller";

// Mounted at /api/intentions (behind requireAuth).
const router = Router();

router.get("/", intentions.listIntentions);
router.post("/", intentions.createIntention);
router.patch("/:id", intentions.updateIntention);
router.delete("/:id", intentions.deleteIntention);

export default router;
