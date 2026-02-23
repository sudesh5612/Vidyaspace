// src/db/schema/invitation.ts
import crypto from "crypto";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import {
  organizationRoleEnum,
  invitationStatusEnum,
} from "./enums";
import { organizations, users } from "./users";

/* EMAIL STATUS ENUM */
import { pgEnum } from "drizzle-orm/pg-core";
export const invitationEmailStatusEnum = pgEnum(
  "invitation_email_status",
  ["QUEUED", "SENT", "DELIVERED", "FAILED", "BOUNCED"]
);

/* INVITATIONS */
export const organizationInvitations = pgTable(
  "organization_invitations",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    invitedEmail: varchar("invited_email", { length: 255 }).notNull(),
    invitedRole: organizationRoleEnum("invited_role").notNull(),
    inviteToken: varchar("invite_token", { length: 255 })
      .notNull()
      .unique(),
    status: invitationStatusEnum("status").default("PENDING").notNull(),
    invitedById: text("invited_by_id")
      .notNull()
      .references(() => users.id),
    invitedUserId: text("invited_user_id").references(() => users.id),
    expiresAt: timestamp("expires_at").notNull(),
    acceptedAt: timestamp("accepted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    orgEmailIdx: uniqueIndex("org_email_idx").on(
      table.organizationId,
      table.invitedEmail
    ),
  })
);

/* EMAIL LOGS */
export const invitationEmailLogs = pgTable("invitation_email_logs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  invitationId: text("invitation_id")
    .notNull()
    .references(() => organizationInvitations.id, { onDelete: "cascade" }),
  toEmail: varchar("to_email", { length: 255 }).notNull(),
  messageId: varchar("message_id", { length: 255 }),
  status: invitationEmailStatusEnum("status").default("QUEUED").notNull(),
  error: text("error"),
  providerPayload: jsonb("provider_payload"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const invitationRelations = relations(
  organizationInvitations,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [organizationInvitations.organizationId],
      references: [organizations.id],
    }),
    sender: one(users, {
      fields: [organizationInvitations.invitedById],
      references: [users.id],
    }),
    emailLogs: many(invitationEmailLogs),
  })
);
