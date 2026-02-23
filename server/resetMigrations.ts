import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({
  host: "localhost",       // your DB host
  port: 5432,              // your DB port
  user: "prave",           // your DB user
  password: "your_password", // your DB password
  database: "cbeestest",   // your DB name
});

async function resetMigrations() {
  const db = drizzle(pool);
  await db.execute(`DROP TABLE IF EXISTS drizzle_migrations;`);
  console.log("✅ Drizzle migration history cleared");
  await pool.end();
}

resetMigrations();
