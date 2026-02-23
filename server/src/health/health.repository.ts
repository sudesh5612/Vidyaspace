/**
 * Health Repository
 * Handles DB status check
 */

import { sql } from "drizzle-orm";
import db from "../config/database";

export const healthRepository = {
  async checkDatabase() {
    await db.execute(sql`SELECT 1`);
    return "connected";
  },
};
