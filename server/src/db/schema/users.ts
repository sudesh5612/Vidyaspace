/**
 * Drizzle ORM Schema - Users and Organizations
 * User, Organization, and related tables
 */
import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  integer,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { userRoleEnum, organizationRoleEnum, invitationStatusEnum, invitationEmailStatusEnum } from './enums';

// Users table
export const users = pgTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  clerkId: varchar('clerk_id', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  firstName: varchar('first_name', { length: 255 }).notNull(),
  lastName: varchar('last_name', { length: 255 }).notNull(),
  avatar: text('avatar'),
  role: userRoleEnum('role').default('STUDENT').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// User Organizations (junction table)
export const userOrganizations = pgTable(
  'user_organizations',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    role: organizationRoleEnum('role').default('STUDENT').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      userOrgIdx: uniqueIndex('user_org_idx').on(table.userId, table.organizationId),
    };
  }
);

// Organizations table
export const organizations = pgTable('organizations', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  domain: varchar('domain', { length: 255 }).unique(),
  description: text('description'),
  settings: jsonb('settings'),
  isActive: boolean('is_active').default(true).notNull(),
  maxMembers: integer('max_members').default(1000),
  createdById: text('created_by_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Organization Invitations table
export const organizationInvitations = pgTable(
  'organization_invitations',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    invitedEmail: varchar('invited_email', { length: 255 }).notNull(),
    invitedRole: organizationRoleEnum('invited_role').default('STUDENT').notNull(),
    inviteToken: varchar('invite_token', { length: 255 }).notNull().unique(),
    status: invitationStatusEnum('status').default('PENDING').notNull(),
    invitedById: text('invited_by_id')
      .notNull()
      .references(() => users.id),
    invitedUserId: text('invited_user_id').references(() => users.id),
    expiresAt: timestamp('expires_at').notNull(),
    acceptedAt: timestamp('accepted_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      orgEmailIdx: uniqueIndex('org_email_idx').on(
        table.organizationId,
        table.invitedEmail
      ),
    };
  }
);

//Email Logs
export const invitationEmailLogs = pgTable("invitation_email_logs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  invitationId: text("invitation_id")
    .notNull()
    .references(() => organizationInvitations.id, { onDelete: "cascade" }),
  toEmail: varchar("to_email", { length: 255 }).notNull(),
  messageId: varchar("message_id", { length: 255 }),
  status: invitationEmailStatusEnum("status").default("CREATED").notNull(),
  error: text("error"),
  providerPayload: jsonb("provider_payload"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  organizationMemberships: many(userOrganizations),
  createdOrganizations: many(organizations),
  sentInvitations: many(organizationInvitations, { relationName: 'sender' }),
  receivedInvitations: many(organizationInvitations, { relationName: 'receiver' }),
}));

export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  creator: one(users, {
    fields: [organizations.createdById],
    references: [users.id],
  }),
  members: many(userOrganizations),
  invitations: many(organizationInvitations),
}));

export const userOrganizationsRelations = relations(userOrganizations, ({ one }) => ({
  user: one(users, {
    fields: [userOrganizations.userId],
    references: [users.id],
  }),
  organization: one(organizations, {
    fields: [userOrganizations.organizationId],
    references: [organizations.id],
  }),
}));

export const organizationInvitationsRelations = relations(
  organizationInvitations,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [organizationInvitations.organizationId],
      references: [organizations.id],
    }),
    invitedBy: one(users, {
      fields: [organizationInvitations.invitedById],
      references: [users.id],
      relationName: 'sender',
    }),
    invitedUser: one(users, {
      fields: [organizationInvitations.invitedUserId],
      references: [users.id],
      relationName: 'receiver',
    }),
  })
);
export const invitationEmailLogsRelations = relations(invitationEmailLogs, ({ one }) => ({
  invitation: one(organizationInvitations, {
    fields: [invitationEmailLogs.invitationId],
    references: [organizationInvitations.id],
  }),
}));