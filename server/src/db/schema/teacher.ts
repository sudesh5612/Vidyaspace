// src/db/schema/teacher.ts
import { pgTable, text, timestamp, varchar, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { organizations } from './users'; // assuming organizations table exists
import { users } from './users'; // assuming users table exists

export const teachers = pgTable('teachers', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
  return {
    emailUnique: uniqueIndex('teacher_email_unique').on(table.email),
  };
});

// Relations
export const teachersRelations = relations(teachers, ({ one }) => ({
  organization: one(organizations, {
    fields: [teachers.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [teachers.userId],
    references: [users.id],
  }),
}));
