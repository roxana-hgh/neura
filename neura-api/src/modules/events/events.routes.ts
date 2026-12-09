import { Router } from "express";
import * as events from "@/modules/events/events.controller";

// Mounted at /api/events (behind requireAuth). /calendar is registered before /:id.
const router = Router();

router.get("/", events.listEvents);
router.post("/", events.createEvent);
router.get("/calendar", events.listOccurrences);
router.patch("/:id", events.updateEvent);
router.delete("/:id", events.deleteEvent);

export default router;
