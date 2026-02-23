/**
 * Drizzle ORM Schema - Proctoring and Forums
 * ProctoringSession, ProctoringRecording, Forum, and Analytics tables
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
import {
  proctoringStatusEnum,
  recordingStatusEnum,
  analyticsTypeEnum,
} from './enums';
import { users } from './users';
import { organizations } from './users';
import { tests } from './tests';

// Proctoring Sessions table
export const proctoringSessions = pgTable('proctoring_sessions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  testId: text('test_id')
    .notNull()
    .references(() => tests.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').notNull(),
  sessionId: varchar('session_id', { length: 255 }).notNull().unique(),
  roomId: text('room_id'),
  peerId: text('peer_id'),
  status: proctoringStatusEnum('status').default('ACTIVE').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  endedAt: timestamp('ended_at'),
  videoRecordings: jsonb('video_recordings'),
  screenRecordings: jsonb('screen_recordings'),
  audioRecordings: jsonb('audio_recordings'),
  violations: jsonb('violations'),
  peerConnectionId: text('peer_connection_id'),
  iceServers: jsonb('ice_servers'),
  producerIds: jsonb('producer_ids'),
  connectionQuality: jsonb('connection_quality'),
  browserInfo: jsonb('browser_info'),
  consentGiven: boolean('consent_given').default(false).notNull(),
  consentTimestamp: timestamp('consent_timestamp'),
});

// Proctoring Recordings table
export const proctoringRecordings = pgTable('proctoring_recordings', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  testId: text('test_id')
    .notNull()
    .references(() => tests.id, { onDelete: 'cascade' }),
  recordingId: varchar('recording_id', { length: 255 }).notNull().unique(),
  roomName: varchar('room_name', { length: 255 }).notNull(),
  status: recordingStatusEnum('status').default('RECORDING').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  endedAt: timestamp('ended_at'),
  startedBy: text('started_by')
    .notNull()
    .references(() => users.id),
  endedBy: text('ended_by').references(() => users.id),
  metadata: jsonb('metadata'),
  fileUrl: text('file_url'),
  fileSize: integer('file_size'),
  duration: integer('duration'),
});

// Forums table
export const forums = pgTable('forums', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  courseId: text('course_id'),
  isGeneral: boolean('is_general').default(true).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdById: text('created_by_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Forum Posts table
export const forumPosts = pgTable('forum_posts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').notNull(),
  forumId: text('forum_id')
    .notNull()
    .references(() => forums.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').notNull(),
  authorId: text('author_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  isPinned: boolean('is_pinned').default(false).notNull(),
  isLocked: boolean('is_locked').default(false).notNull(),
  viewCount: integer('view_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Forum Replies table
export const forumReplies: any = pgTable('forum_replies', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  content: text('content').notNull(),
  postId: text('post_id')
    .notNull()
    .references(() => forumPosts.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').notNull(),
  authorId: text('author_id')
    .notNull()
    .references(() => users.id),
  parentReplyId: text('parent_reply_id').references((): any => forumReplies.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Analytics table
export const analytics = pgTable('analytics', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  type: analyticsTypeEnum('type').notNull(),
  data: jsonb('data').notNull(),
  metadata: jsonb('metadata'),
  dateRange: jsonb('date_range'),
  createdById: text('created_by_id'),
  date: timestamp('date').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const proctoringSessionsRelations = relations(proctoringSessions, ({ one }) => ({
  test: one(tests, {
    fields: [proctoringSessions.testId],
    references: [tests.id],
  }),
  user: one(users, {
    fields: [proctoringSessions.userId],
    references: [users.id],
  }),
}));

export const proctoringRecordingsRelations = relations(
  proctoringRecordings,
  ({ one }) => ({
    test: one(tests, {
      fields: [proctoringRecordings.testId],
      references: [tests.id],
    }),
    startedByUser: one(users, {
      fields: [proctoringRecordings.startedBy],
      references: [users.id],
      relationName: 'recordingStarter',
    }),
    endedByUser: one(users, {
      fields: [proctoringRecordings.endedBy],
      references: [users.id],
      relationName: 'recordingEnder',
    }),
  })
);

export const forumsRelations = relations(forums, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [forums.organizationId],
    references: [organizations.id],
  }),
  posts: many(forumPosts),
}));

export const forumPostsRelations = relations(forumPosts, ({ one, many }) => ({
  forum: one(forums, {
    fields: [forumPosts.forumId],
    references: [forums.id],
  }),
  author: one(users, {
    fields: [forumPosts.authorId],
    references: [users.id],
  }),
  replies: many(forumReplies),
}));

export const forumRepliesRelations = relations(forumReplies, ({ one, many }) => ({
  post: one(forumPosts, {
    fields: [forumReplies.postId],
    references: [forumPosts.id],
  }),
  author: one(users, {
    fields: [forumReplies.authorId],
    references: [users.id],
  }),
  parentReply: one(forumReplies, {
    fields: [forumReplies.parentReplyId],
    references: [forumReplies.id],
    relationName: 'replyThread',
  }),
  childReplies: many(forumReplies, {
    relationName: 'replyThread',
  }),
}));

export const analyticsRelations = relations(analytics, ({ one }) => ({
  organization: one(organizations, {
    fields: [analytics.organizationId],
    references: [organizations.id],
  }),
}));
