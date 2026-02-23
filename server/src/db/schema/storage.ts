// src/db/schema/storage.ts
import { pgTable, text, integer, varchar, timestamp } from 'drizzle-orm/pg-core';

export const storageFiles = pgTable('storage_files', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  filename: varchar('filename', { length: 255 }).notNull(),
  s3Key: text('s3_key').notNull(), // S3 object key
  url: text('url').notNull(), // Public URL
  userId: text('user_id').notNull(),
  organizationId: text('organization_id').notNull(),
  size: integer('size').notNull(),
  type: varchar('type', { length: 50 }).notNull(),
  category: varchar('category', { length: 50 }).default('images'), // e.g., 'images', 'documents', 'videos'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
