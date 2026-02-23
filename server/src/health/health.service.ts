/**
 * Health Service
 * Business logic for health check
 */

import { healthRepository } from "./health.repository";

export const healthService = {
  async getHealthStatus() {
    const dbStatus = await healthRepository.checkDatabase();

    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      services: {
        database: dbStatus,
      },
      version: "2.0.0",
      orm: "drizzle",
    };
  },
};
