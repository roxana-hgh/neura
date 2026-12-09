import { Router } from "express";
import * as shopping from "@/modules/shopping/shopping.controller";

// Mounted at /api/shopping (behind requireAuth).
const router = Router();

router.get("/suggestions", shopping.suggestions);

router.get("/lists", shopping.listLists);
router.post("/lists", shopping.createList);
// static path before /:id
router.patch("/lists/reorder", shopping.reorderLists);
router.get("/lists/:id", shopping.getList);
router.patch("/lists/:id", shopping.updateList);
router.delete("/lists/:id", shopping.deleteList);

router.post("/lists/:id/items", shopping.addItems);
router.patch("/lists/:id/items/reorder", shopping.reorderItems);
router.delete("/lists/:id/items/checked", shopping.clearChecked);
router.post("/lists/:id/uncheck-all", shopping.uncheckAll);

router.patch("/items/:id", shopping.updateItem);
router.delete("/items/:id", shopping.deleteItem);

export default router;
