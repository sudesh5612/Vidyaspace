import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './src/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
    // SSL is required for DigitalOcean - allow self-signed certs
    ssl: {
      rejectUnauthorized: false,
    },
  },
  verbose: true,
  strict: true,
});


