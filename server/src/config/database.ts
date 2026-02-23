import { Pool } from "pg";
import dotenv from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import AppEnvironments from "../constants/AppEnvironments";
import * as schema from "../db/schema";
dotenv.config();

// PostgreSQL connection pool configuration using connection string
// Remove sslmode from connection string if present and handle SSL separately
const connectionString =
  process.env.DATABASE_URL?.replace(
    /[?&]sslmode=(require|disable|allow|prefer|verify-ca|verify-full)/g,
    ""
  ) || "";

// SSL Configuration
// For production with proper CA cert, set DATABASE_CA_CERT env variable
// Can be either: file path (./ca-certificate.crt) or certificate string
const getSSLConfig = () => {
  if (!connectionString) return false; // No SSL for local dev without connection string
  
  // For SSH tunneling (localhost connections), use SSL but skip hostname verification
  // DigitalOcean requires SSL even through tunnels, but hostname will be 'localhost'
  if (connectionString.includes('localhost') || connectionString.includes('127.0.0.1')) {
    console.log('🔒 SSH tunnel detected - using SSL with rejectUnauthorized: false');
    return { rejectUnauthorized: false };
  }
  
  // If CA certificate is provided (recommended for production)
  if (process.env.DATABASE_CA_CERT) {
    try {
      const fs = require("fs");
      const path = require("path");

      // Check if it's a file path
      let caCert: string;
      if (
        process.env.DATABASE_CA_CERT.includes(".crt") ||
        process.env.DATABASE_CA_CERT.includes(".pem")
      ) {
        // It's a file path
        const certPath = path.isAbsolute(process.env.DATABASE_CA_CERT)
          ? process.env.DATABASE_CA_CERT
          : path.resolve(process.cwd(), process.env.DATABASE_CA_CERT);
        caCert = fs.readFileSync(certPath, "utf8");
      } else {
        // It's the certificate content directly
        caCert = process.env.DATABASE_CA_CERT.replace(/\\n/g, "\n");
      }

      return {
        rejectUnauthorized: true,
        ca: caCert,
      };
    } catch (error) {
      console.error("❌ Failed to load DATABASE_CA_CERT:", error);
      console.warn("⚠️  Falling back to rejectUnauthorized: false");
    }
  }

  // Fallback: Allow self-signed certificates (less secure, but functional)
  // Only use in development or if you trust your network
  if (process.env.NODE_ENV === AppEnvironments.Development) {
    return { rejectUnauthorized: false };
  }

  // Production without CA cert - use with caution
  console.warn(
    "⚠️  WARNING: Using rejectUnauthorized: false in production. Set DATABASE_CA_CERT for better security."
  );
  return { rejectUnauthorized: false };
};

const pool = new Pool({
  connectionString,
   ssl: getSSLConfig(),
  max: 10, // Reduced from 20 to prevent connection exhaustion (DigitalOcean limit: 25)
  min: 2, // Maintain minimum connections
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // 10 seconds for connection
  statement_timeout: 30000, // 30 seconds for queries (increased for large dataset operations)
  query_timeout: 30000, // Additional safety net - 30 seconds for query execution
  allowExitOnIdle: false,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

// Connection pool monitoring
let logInterval: NodeJS.Timeout;
if (process.env.NODE_ENV === AppEnvironments.Development) {
  logInterval = setInterval(() => {
    console.log(`📊 Pool Stats - Total: ${pool.totalCount}, Idle: ${pool.idleCount}, Waiting: ${pool.waitingCount}`);
  }, 30000); // Log every 30 seconds in development
}

// Test database connection
pool.on("connect", (client) => {
  console.log("✅ Connected to PostgreSQL database");
});

pool.on("acquire", (client) => {
  // Track when connections are acquired
  if (process.env.NODE_ENV === AppEnvironments.Development) {
    console.log(`🔗 Connection acquired - Total: ${pool.totalCount}, Idle: ${pool.idleCount}`);
  }
});

pool.on("remove", (client) => {
  console.log(`⚠️  Connection removed from pool - Total: ${pool.totalCount}`);
});

pool.on("error", (err, client) => {
  console.error("❌ Unexpected error on idle client", err);
  // Don't exit on error - let the pool handle it
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, closing database pool...');
  if (logInterval) clearInterval(logInterval);
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT received, closing database pool...');
  if (logInterval) clearInterval(logInterval);
  await pool.end();
  process.exit(0);
});

export { pool };
const db = drizzle(pool, {
  schema,
  logger: process.env.NODE_ENV === AppEnvironments.Development ? true : false,
});

/**
 * Execute a query with extended timeout for large dataset operations
 * Use this for queries that might take longer than the default 30 seconds
 * 
 * @param queryFn - The query function to execute
 * @param timeoutMs - Timeout in milliseconds (default: 60000 = 60 seconds)
 * @returns Query result
 * 
 * @example
 * const results = await withExtendedTimeout(
 *   async () => await db.select().from(tests).where(...),
 *   60000 // 60 seconds
 * );
 */
export async function withExtendedTimeout<T>(
  queryFn: () => Promise<T>,
  timeoutMs: number = 60000
): Promise<T> {
  const client = await pool.connect();
  
  try {
    // Set custom timeout for this specific connection
    await client.query(`SET statement_timeout = ${timeoutMs}`);
    
    // Execute the query function
    const result = await queryFn();
    
    return result;
  } finally {
    // Reset to default timeout and release connection
    try {
      await client.query('SET statement_timeout = 30000');
    } catch (err) {
      console.warn('Failed to reset statement_timeout:', err);
    }
    client.release();
  }
}

/**
 * Database query timeout presets for different operation types
 */
export const QueryTimeouts = {
  /** Standard queries - 30 seconds */
  STANDARD: 30000,
  /** Large dataset queries (10K+ records) - 60 seconds */
  LARGE_DATASET: 60000,
  /** Heavy aggregation queries - 90 seconds */
  HEAVY_AGGREGATION: 90000,
  /** Bulk operations (imports, exports) - 120 seconds */
  BULK_OPERATION: 120000,
} as const;

export default db;
