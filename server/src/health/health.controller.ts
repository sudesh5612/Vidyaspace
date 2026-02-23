/**
 * Health Controller
 */

import { Request, Response } from "express";
import { healthService } from "./health.service";

export const healthController = {
  async getHealth(req: Request, res: Response) {
    try {
      const result = await healthService.getHealthStatus();
      res.json(result);
    } catch (err) {
      res.status(503).json({
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        error: "Database unavailable",
      });
    }
  },
};
