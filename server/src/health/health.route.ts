/**
 * Health Routes
 */

import { Router } from "express";
import { healthController } from "./health.controller";

const router = Router();

/**
 * GET /api/health
 */
router.get("/", healthController.getHealth);

export default router;
