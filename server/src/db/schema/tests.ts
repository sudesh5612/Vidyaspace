/**
 * Drizzle ORM Schema - Tests and Submissions
 * Test, Question, TestSubmission, and Answer tables
 */
import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  integer,
  jsonb,
  real,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { questionTypeEnum, submissionStatusEnum } from './enums';
import { users } from './users';
import { organizations } from './users';
import { courses } from './courses';

// Tests table
export const tests = pgTable('tests', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  instructions: text('instructions'),
  testType: varchar('test_type', { length: 100 }).default('FULL_LENGTH').notNull(),
  categories: jsonb('categories').$type<string[]>().default([]).notNull(),
  duration: integer('duration').notNull(),
  totalMarks: integer('total_marks').notNull(),
  passingMarks: integer('passing_marks').notNull(),
  isLive: boolean('is_live').default(false).notNull(),
  scheduledAt: timestamp('scheduled_at'),
  endTime: timestamp('end_time'),
  createdById: text('created_by_id').notNull(),
  isGlobal: boolean('is_global').default(false).notNull(), // if true, available to all organizations
  resultsReleased: boolean('results_released').default(false).notNull(),
  isPublished: boolean('is_published').default(false).notNull(),
  enableFreeTier: boolean('enable_free_tier').default(false).notNull(), // Free tier access
  proctoringRequired: boolean('proctoring_required').default(false).notNull(), // Requires Pro subscription
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  thumbnail: text('thumbnail'),
  settings: jsonb('settings'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  testContent:jsonb('test_content'),
});

// Organization Tests (junction table)
export const organizationTests = pgTable(
  'organization_tests',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    testId: text('test_id')
      .notNull()
      .references(() => tests.id, { onDelete: 'cascade' }),
    courseId: text('course_id').references(() => courses.id, { onDelete: 'set null' }),
    addedById: text('added_by_id').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    scheduledAt: timestamp('scheduled_at'),
    endTime: timestamp('end_time'),
    customSettings: jsonb('custom_settings'),
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      orgTestIdx: uniqueIndex('org_test_idx').on(table.organizationId, table.testId),
    };
  }
);

// Questions table
export const questions = pgTable('questions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  testId: text('test_id')
    .notNull()
    .references(() => tests.id, { onDelete: 'cascade' }),
  question: text('question').notNull(),
  questionDescription: text('question_description'),
  type: questionTypeEnum('type').notNull(),
  options: jsonb('options'),
  correctAnswer: text('correct_answer'),
  marks: integer('marks').notNull(),
  position: integer('position').notNull(),
  images: jsonb('images').$type<string[]>().default([]).notNull(),
  explanation: text('explanation'),
  explanationImages: jsonb('explanation_images').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  questionContent:jsonb('question_content'),
});

// Test Submissions table
export const testSubmissions = pgTable(
  'test_submissions',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    testId: text('test_id')
      .notNull()
      .references(() => tests.id, { onDelete: 'cascade' }),
    organizationId: text('organization_id').notNull(),
    attemptNumber: integer('attempt_number').notNull().default(1),
    status: submissionStatusEnum('status').default('NOT_STARTED').notNull(),
    score: real('score'),
    totalMarks: integer('total_marks').notNull(),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    submittedAt: timestamp('submitted_at'),
    gradedAt: timestamp('graded_at'),
    gradedById: text('graded_by_id'),
  },
  (table) => {
    return {
      userTestOrgAttemptIdx: uniqueIndex('user_test_org_attempt_idx').on(
        table.userId,
        table.testId,
        table.organizationId,
        table.attemptNumber
      ),
    };
  }
);

// Answers table
export const answers = pgTable(
  'answers',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    submissionId: text('submission_id')
      .notNull()
      .references(() => testSubmissions.id, { onDelete: 'cascade' }),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    answer: text('answer').notNull(),
    isCorrect: boolean('is_correct'),
    marksAwarded: integer('marks_awarded'),
    score: real('score'),
    gradedById: text('graded_by_id'),
    gradedAt: timestamp('graded_at'),
    isGraded: boolean('is_graded').default(false).notNull(),
    locked: boolean('locked').default(false).notNull(),
    feedback: text('feedback'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    answerContent:jsonb('answer_content'),
  },
  (table) => {
    return {
      submissionQuestionIdx: uniqueIndex('submission_question_idx').on(
        table.submissionId,
        table.questionId
      ),
    };
  }
);

// Relations
export const testsRelations = relations(tests, ({ many }) => ({
  questions: many(questions),
  submissions: many(testSubmissions),
  organizationTests: many(organizationTests),
}));

export const organizationTestsRelations = relations(organizationTests, ({ one }) => ({
  organization: one(organizations, {
    fields: [organizationTests.organizationId],
    references: [organizations.id],
  }),
  test: one(tests, {
    fields: [organizationTests.testId],
    references: [tests.id],
  }),
  course: one(courses, {
    fields: [organizationTests.courseId],
    references: [courses.id],
  }),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  test: one(tests, {
    fields: [questions.testId],
    references: [tests.id],
  }),
  answers: many(answers),
}));

export const testSubmissionsRelations = relations(testSubmissions, ({ one, many }) => ({
  user: one(users, {
    fields: [testSubmissions.userId],
    references: [users.id],
  }),
  test: one(tests, {
    fields: [testSubmissions.testId],
    references: [tests.id],
  }),
  answers: many(answers),
}));

export const answersRelations = relations(answers, ({ one }) => ({
  submission: one(testSubmissions, {
    fields: [answers.submissionId],
    references: [testSubmissions.id],
  }),
  question: one(questions, {
    fields: [answers.questionId],
    references: [questions.id],
  }),
}));
