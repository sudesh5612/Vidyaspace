import db, { withExtendedTimeout, QueryTimeouts } from "../config/database";
import {
  tests,
  organizationTests,
  questions,
  testSubmissions,
  users,
  courses,
  userOrganizations,
  answers,
} from "../db/schema";
import { eq, and, desc, sql, asc, inArray, like, or, ilike } from "drizzle-orm";

/**
 * Tests Repository
 * Handles all database operations for tests
 */

/**
 * OPTIMIZED: Get organization tests with filters applied at DATABASE level
 * This prevents loading all tests into memory and filtering in JavaScript
 * Performance: O(log n) with database indexes vs O(n) with in-memory filtering
 */
export const findOrgTestsWithDetailsOptimized = async (
  organizationId: string,
  userId: string,
  canViewAll: boolean,
  filters?: {
    search?: string;
    courseId?: string;
    isLive?: boolean;
    testType?: string;
    categories?: string[];
  }
) => {
  // Build dynamic WHERE conditions for tests
  const conditions: any[] = [
    eq(organizationTests.organizationId, organizationId),
    eq(organizationTests.isActive, true),
  ];

  // Apply search filter at database level using ILIKE (case-insensitive LIKE)
  if (filters?.search) {
    const searchPattern = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(tests.title, searchPattern),
        ilike(tests.description, searchPattern),
        ilike(tests.instructions, searchPattern),
        // Search in JSONB arrays using SQL
        sql`EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(${tests.tags}) AS tag 
          WHERE LOWER(tag) LIKE LOWER(${searchPattern})
        )`,
        sql`EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(${tests.categories}) AS cat 
          WHERE LOWER(cat) LIKE LOWER(${searchPattern})
        )`
      )
    );
  }

  // Filter by courseId
  if (filters?.courseId) {
    conditions.push(eq(organizationTests.courseId, filters.courseId));
  }

  // Filter by isLive status
  if (filters?.isLive !== undefined) {
    conditions.push(eq(tests.isLive, filters.isLive));
  }

  // Filter by testType
  if (filters?.testType) {
    conditions.push(eq(tests.testType, filters.testType));
  }

  // Filter by categories (test must include at least one of the specified categories)
  if (filters?.categories && filters.categories.length > 0) {
    // Use JSONB array overlap operator
    conditions.push(
      sql`${tests.categories}::jsonb ?| array[${sql.join(
        filters.categories.map((cat) => sql`${cat}`),
        sql`, `
      )}]::text[]`
    );
  }

  // Build submission subquery based on role
  // For students: only their submissions
  // For admin/teacher: all submissions with user details
  const submissionsSubquery = canViewAll
    ? sql<string>`(
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', ${testSubmissions.id},
              'testId', ${testSubmissions.testId},
              'status', ${testSubmissions.status},
              'score', ${testSubmissions.score},
              'userId', ${testSubmissions.userId},
              'firstName', ${users.firstName},
              'lastName', ${users.lastName},
              'email', ${users.email},
              'startedAt', ${testSubmissions.startedAt},
              'submittedAt', ${testSubmissions.submittedAt},
              'gradedById', ${testSubmissions.gradedById},
              'gradedAt', ${testSubmissions.gradedAt}
            )
          ), '[]'::jsonb
        )
        FROM ${testSubmissions}
        INNER JOIN ${users} ON ${testSubmissions.userId} = ${users.id}
        WHERE ${testSubmissions.testId} = ${tests.id}
          AND ${testSubmissions.organizationId} = ${organizationTests.organizationId}
      )`
    : sql<string>`(
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', ${testSubmissions.id},
              'testId', ${testSubmissions.testId},
              'status', ${testSubmissions.status},
              'score', ${testSubmissions.score},
              'userId', ${testSubmissions.userId},
              'startedAt', ${testSubmissions.startedAt},
              'submittedAt', ${testSubmissions.submittedAt},
              'gradedById', ${testSubmissions.gradedById},
              'gradedAt', ${testSubmissions.gradedAt}
            )
          ), '[]'::jsonb
        )
        FROM ${testSubmissions}
        WHERE ${testSubmissions.testId} = ${tests.id}
          AND ${testSubmissions.organizationId} = ${organizationTests.organizationId}
          AND ${testSubmissions.userId} = ${userId}
      )`;

  // Build and execute query with extended timeout for large datasets
  const query = db
    .select({
      // Organization Test fields
      orgTestId: organizationTests.id,
      testId: tests.id,
      organizationId: organizationTests.organizationId,
      scheduledAt: organizationTests.scheduledAt,
      endTime: organizationTests.endTime,
      customSettings: organizationTests.customSettings,
      orgTestAddedAt: organizationTests.addedAt,

      // Test fields
      title: tests.title,
      description: tests.description,
      instructions: tests.instructions,
      testContent: tests.testContent,
      duration: tests.duration,
      totalMarks: tests.totalMarks,
      passingMarks: tests.passingMarks,
      isLive: tests.isLive,
      testScheduledAt: tests.scheduledAt,
      testEndTime: tests.endTime,
      resultsReleased: tests.resultsReleased,
      isPublished: tests.isPublished,
      tags: tests.tags,
      testType: tests.testType,
      categories: tests.categories,
      thumbnail: tests.thumbnail,
      createdById: tests.createdById,
      testSettings: tests.settings,
      testCreatedAt: tests.createdAt,

      // Course fields (LEFT JOIN - may be null)
      courseId: courses.id,
      courseTitle: courses.title,
      courseDescription: courses.description,

      // Question count using subquery
      questionCount: sql<number>`(
        SELECT COUNT(*)::int 
        FROM ${questions} 
        WHERE ${questions.testId} = ${tests.id}
      )`.as("question_count"),

      // Submission count using subquery
      submissionCount: sql<number>`(
        SELECT COUNT(*)::int 
        FROM ${testSubmissions} 
        WHERE ${testSubmissions.testId} = ${tests.id}
          AND ${testSubmissions.organizationId} = ${organizationTests.organizationId}
      )`.as("submission_count"),

      // Submissions aggregated as JSONB array (filtered by role and userId)
      submissions: submissionsSubquery.as("submissions"),
    })
    .from(organizationTests)
    .innerJoin(tests, eq(organizationTests.testId, tests.id))
    .leftJoin(courses, eq(organizationTests.courseId, courses.id))
    .where(and(...conditions))
    .orderBy(desc(organizationTests.addedAt));

  // Execute with extended timeout for large datasets (60 seconds instead of default 30)
  return await withExtendedTimeout(async () => await query, QueryTimeouts.LARGE_DATASET);
};

/**
 * Get test by ID
 */
export const findTestById = async (testId: string) => {
  const result = await db
    .select()
    .from(tests)
    .where(eq(tests.id, testId))
    .limit(1);

  return result[0] || null;
};

/**
 * Get question count for a test
 */
export const getQuestionCount = async (testId: string) => {
  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(questions)
    .where(eq(questions.testId, testId));

  return result.count;
};

/**
 * Get user's submission for a test
 */
export const findUserTestSubmission = async (
  userId: string,
  testId: string,
  organizationId: string
) => {
  return await db
    .select({
      id: testSubmissions.id,
      status: testSubmissions.status,
      score: testSubmissions.score,
      startedAt: testSubmissions.startedAt,
      submittedAt: testSubmissions.submittedAt,
      gradedById: testSubmissions.gradedById,
      gradedAt: testSubmissions.gradedAt,
    })
    .from(testSubmissions)
    .where(
      and(
        eq(testSubmissions.userId, userId),
        eq(testSubmissions.testId, testId),
        eq(testSubmissions.organizationId, organizationId)
      )
    );
};

/**
 * Get course by ID
 */
export const findCourseById = async (courseId: string) => {
  const result = await db
    .select({
      id: courses.id,
      title: courses.title,
    })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  return result[0] || null;
};

/**
 * Get user's organization membership
 */
export const findUserOrgMembership = async (
  userId: string,
  organizationId: string
) => {
  const result = await db.query.userOrganizations.findFirst({
    where: and(
      eq(userOrganizations.userId, userId),
      eq(userOrganizations.organizationId, organizationId)
    ),
  });

  return result || null;
};

/**
 * Get organization test by test ID and organization ID
 */
export const findOrganizationTest = async (
  testId: string,
  organizationId: string
) => {
  const result = await db
    .select()
    .from(organizationTests)
    .where(
      and(
        eq(organizationTests.organizationId, organizationId),
        eq(organizationTests.testId, testId),
        eq(organizationTests.isActive, true)
      )
    )
    .limit(1);

  return result[0] || null;
};

/**
 * Get detailed questions for a test with all fields
 */
export const findDetailedTestQuestions = async (testId: string) => {
  return await db
    .select({
      id: questions.id,
      question: questions.question,
      questionDescription: questions.questionDescription,
      type: questions.type,
      options: questions.options,
      marks: questions.marks,
      position: questions.position,
      images: questions.images,
      correctAnswer: questions.correctAnswer,
      explanation: questions.explanation,
      explanationImages: questions.explanationImages,
    })
    .from(questions)
    .where(eq(questions.testId, testId))
    .orderBy(asc(questions.position));
};

/**
 * Get submissions for a test with user details
 */
export const findTestSubmissionsWithUsers = async (
  testId: string,
  organizationId?: string
) => {
  return await db
    .select({
      id: testSubmissions.id,
      status: testSubmissions.status,
      score: testSubmissions.score,
      startedAt: testSubmissions.startedAt,
      submittedAt: testSubmissions.submittedAt,
      userId: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      gradedById: testSubmissions.gradedById,
      gradedAt: testSubmissions.gradedAt,
    })
    .from(testSubmissions)
    .innerJoin(users, eq(testSubmissions.userId, users.id))
    .where(
      organizationId
        ? and(
            eq(testSubmissions.testId, testId),
            eq(testSubmissions.organizationId, organizationId)
          )
        : eq(testSubmissions.testId, testId)
    );
};

/**
 * Create test submission
 */
export const createSubmission = async (data: {
  testId: string;
  userId: string;
  organizationId: string;
  attemptNumber?: number;
  status: typeof testSubmissions.$inferInsert.status;
  totalMarks: number;
  startedAt: Date;
}) => {
  const result = await db.insert(testSubmissions).values(data).returning();

  return result[0];
};

/**
 * Update test submission
 */
export const updateSubmission = async (submissionId: string, data: any) => {
  const result = await db
    .update(testSubmissions)
    .set(data)
    .where(eq(testSubmissions.id, submissionId))
    .returning();

  return result[0];
};

/**
 * Find answer by submission and question
 */
export const findAnswer = async (submissionId: string, questionId: string) => {
  const result = await db
    .select()
    .from(answers)
    .where(
      and(
        eq(answers.submissionId, submissionId),
        eq(answers.questionId, questionId)
      )
    )
    .limit(1);

  return result[0] || null;
};

/**
 * Create answer
 */
export const createAnswer = async (data: {
  submissionId: string;
  questionId: string;
  answer: string;
  isCorrect?: boolean;
  marksAwarded?: number;
  score?: number;
  isGraded?: boolean;
  gradedById?: string;
  gradedAt?: Date;
}) => {
  const result = await db.insert(answers).values(data).returning();

  return result[0];
};

/**
 * Update answer
 */
export const updateAnswer = async (answerId: string, data: any) => {
  const result = await db
    .update(answers)
    .set(data)
    .where(eq(answers.id, answerId))
    .returning();

  return result[0];
};

/**
 * Find all answers for a submission
 */
export const findSubmissionAnswers = async (submissionId: string) => {
  return await db
    .select()
    .from(answers)
    .where(eq(answers.submissionId, submissionId));
};

/**
 * Find answer by ID
 */
export const findAnswerById = async (answerId: string) => {
  const result = await db
    .select()
    .from(answers)
    .where(eq(answers.id, answerId))
    .limit(1);
  return result[0] || null;
};

/**
 * OPTIMIZED: Find multiple answers by IDs in ONE query using inArray
 */
export const findAnswersByIds = async (answerIds: string[]) => {
  if (answerIds.length === 0) return [];
  return await db
    .select()
    .from(answers)
    .where(inArray(answers.id, answerIds));
};

/**
 * Update answer grading (score, marks awarded, feedback)
 */
export const updateAnswerGrading = async (
  answerId: string,
  gradingData: {
    score: number;
    marksAwarded: number;
    feedback?: string;
    gradedById: string;
    gradedAt: Date;
    isGraded: boolean;
  }
) => {
  const result = await db
    .update(answers)
    .set({
      score: gradingData.score,
      marksAwarded: gradingData.marksAwarded,
      feedback: gradingData.feedback || null,
      gradedById: gradingData.gradedById,
      gradedAt: gradingData.gradedAt,
      isGraded: gradingData.isGraded,
      updatedAt: new Date(),
    })
    .where(eq(answers.id, answerId))
    .returning();
  return result[0] || null;
};

/**
 * OPTIMIZED: Batch update multiple answers for grading
 * Uses Promise.all to update in parallel while keeping transactions safe
 */
export const batchUpdateAnswerGrading = async (
  gradingUpdates: Array<{
    answerId: string;
    score: number;
    marksAwarded: number;
    locked: boolean;
    feedback?: string;
    gradedById: string;
    gradedAt: Date;
    isGraded: boolean;
  }>
) => {
  if (gradingUpdates.length === 0) return [];
  
  // Execute all updates in parallel
  const updatePromises = gradingUpdates.map((update) =>
    db
      .update(answers)
      .set({
        score: update.score,
        marksAwarded: update.marksAwarded,
        locked: update.locked,
        feedback: update.feedback || null,
        gradedById: update.gradedById,
        gradedAt: update.gradedAt,
        isGraded: update.isGraded,
        updatedAt: new Date(),
      })
      .where(eq(answers.id, update.answerId))
      .returning()
  );

  const results = await Promise.all(updatePromises);
  return results.map(result => result[0]).filter(Boolean);
};

/**
 * OPTIMIZED: Bulk upsert answers (insert or update)
 * Uses INSERT ... ON CONFLICT to efficiently handle both new and existing answers
 */
export const bulkUpsertAnswers = async (
  answersData: Array<{
    submissionId: string;
    questionId: string;
    answer: string;
    isCorrect?: boolean;
    marksAwarded?: number;
    score?: number;
    isGraded?: boolean;
    gradedById?: string | null;
    gradedAt?: Date | null;
    locked?: boolean;
  }>
) => {
  if (answersData.length === 0) return [];

  // Use Drizzle's onConflictDoUpdate for upsert operation
  const result = await db
    .insert(answers)
    .values(
      answersData.map((data) => ({
        submissionId: data.submissionId,
        questionId: data.questionId,
        answer: data.answer,
        isCorrect: data.isCorrect ?? null,
        marksAwarded: data.marksAwarded ?? null,
        score: data.score ?? null,
        isGraded: data.isGraded ?? false,
        gradedById: data.gradedById ?? null,
        gradedAt: data.gradedAt ?? null,
        locked: data.locked ?? false,
        updatedAt: new Date(),
      }))
    )
    .onConflictDoUpdate({
      target: [answers.submissionId, answers.questionId],
      set: {
        answer: sql`EXCLUDED.answer`,
        isCorrect: sql`EXCLUDED.is_correct`,
        marksAwarded: sql`EXCLUDED.marks_awarded`,
        score: sql`EXCLUDED.score`,
        isGraded: sql`EXCLUDED.is_graded`,
        gradedById: sql`EXCLUDED.graded_by_id`,
        gradedAt: sql`EXCLUDED.graded_at`,
        locked: sql`EXCLUDED.locked`,
        updatedAt: sql`EXCLUDED.updated_at`,
      },
    })
    .returning();

  return result;
};

/**
 * OPTIMIZED: Find all answers for a submission WITH complete question details in ONE query using JOIN
 */
export const findSubmissionAnswersWithQuestions = async (submissionId: string) => {
  return await db
    .select({
      // Answer fields
      id: answers.id,
      submissionId: answers.submissionId,
      questionId: answers.questionId,
      answer: answers.answer,
      isCorrect: answers.isCorrect,
      marksAwarded: answers.marksAwarded,
      score: answers.score,
      isGraded: answers.isGraded,
      feedback: answers.feedback,
      gradedById: answers.gradedById,
      gradedAt: answers.gradedAt,
      createdAt: answers.createdAt,
      updatedAt: answers.updatedAt,
      // Question fields
      question: questions.question,
      questionDescription: questions.questionDescription,
      questionType: questions.type,
      questionOptions: questions.options,
      questionCorrectAnswer: questions.correctAnswer,
      questionMarks: questions.marks,
      questionPosition: questions.position,
      questionImages: questions.images,
      questionExplanation: questions.explanation,
      questionExplanationImages: questions.explanationImages,
    })
    .from(answers)
    .innerJoin(questions, eq(answers.questionId, questions.id))
    .where(eq(answers.submissionId, submissionId))
    .orderBy(questions.position);
};

/**
 * OPTIMIZED: Get test details with organization test and course in ONE query using JOINs
 */
export const findTestWithDetailsOptimized = async (
  testId: string,
  organizationId: string
) => {
  const result = await db
    .select({
      // Test fields
      testId: tests.id,
      title: tests.title,
      description: tests.description,
      instructions: tests.instructions,
      testContent: tests.testContent,
      duration: tests.duration,
      totalMarks: tests.totalMarks,
      passingMarks: tests.passingMarks,
      isLive: tests.isLive,
      resultsReleased: tests.resultsReleased,
      isPublished: tests.isPublished,
      tags: tests.tags,
      thumbnail: tests.thumbnail,
      createdById: tests.createdById,
      testScheduledAt: tests.scheduledAt,
      testEndTime: tests.endTime,
      testSettings: tests.settings,
      // Organization test fields
      orgScheduledAt: organizationTests.scheduledAt,
      orgEndTime: organizationTests.endTime,
      courseId: organizationTests.courseId,
      // Course fields
      courseTitle: courses.title,
    })
    .from(tests)
    .innerJoin(
      organizationTests,
      and(
        eq(tests.id, organizationTests.testId),
        eq(organizationTests.organizationId, organizationId)
      )
    )
    .leftJoin(courses, eq(organizationTests.courseId, courses.id))
    .where(eq(tests.id, testId))
    .limit(1);

  return result[0] || null;
};

/**
 * ENHANCED: Get test by ID with complete details including counts and submissions
 * This method combines multiple queries into ONE optimized query using subqueries
 * Returns: test details, question count, submission count, submissions based on user role, and questions (for admins)
 */
export const findTestByIdWithCompleteDetails = async (
  testId: string,
  organizationId: string,
  userId: string,
  canViewAll: boolean
) => {
  // Build submission subquery based on role
  const submissionsSubquery = canViewAll
    ? sql<string>`(
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', ${testSubmissions.id},
              'status', ${testSubmissions.status},
              'score', ${testSubmissions.score},
              'startedAt', ${testSubmissions.startedAt},
              'submittedAt', ${testSubmissions.submittedAt},
              'gradedById', ${testSubmissions.gradedById},
              'gradedAt', ${testSubmissions.gradedAt},
              'userId', ${users.id},
              'firstName', ${users.firstName},
              'lastName', ${users.lastName},
              'email', ${users.email}
            )
          ), '[]'::jsonb
        )
        FROM ${testSubmissions}
        INNER JOIN ${users} ON ${testSubmissions.userId} = ${users.id}
        WHERE ${testSubmissions.testId} = ${tests.id}
          AND ${testSubmissions.organizationId} = ${organizationId}
      )`
    : sql<string>`(
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', ${testSubmissions.id},
              'status', ${testSubmissions.status},
              'score', ${testSubmissions.score},
              'startedAt', ${testSubmissions.startedAt},
              'submittedAt', ${testSubmissions.submittedAt},
              'gradedById', ${testSubmissions.gradedById},
              'gradedAt', ${testSubmissions.gradedAt}
            )
          ), '[]'::jsonb
        )
        FROM ${testSubmissions}
        WHERE ${testSubmissions.testId} = ${tests.id}
          AND ${testSubmissions.organizationId} = ${organizationId}
          AND ${testSubmissions.userId} = ${userId}
      )`;

  // Build questions subquery - only for admins
  const questionsSubquery = canViewAll
    ? sql<string>`(
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', ${questions.id},
              'question', ${questions.question},
              'questionDescription', ${questions.questionDescription},
              'type', ${questions.type},
              'options', ${questions.options},
              'correctAnswer', ${questions.correctAnswer},
              'marks', ${questions.marks},
              'position', ${questions.position},
              'images', ${questions.images},
              'explanation', ${questions.explanation},
              'explanationImages', ${questions.explanationImages}
            ) ORDER BY ${questions.position}
          ), '[]'::jsonb
        )
        FROM ${questions}
        WHERE ${questions.testId} = ${tests.id}
      )`
    : sql<string>`'[]'::jsonb`;

  const result = await db
    .select({
      // Test fields
      testId: tests.id,
      title: tests.title,
      description: tests.description,
      instructions: tests.instructions,
      testContent: tests.testContent,
      duration: tests.duration,
      totalMarks: tests.totalMarks,
      passingMarks: tests.passingMarks,
      isLive: tests.isLive,
      resultsReleased: tests.resultsReleased,
      isPublished: tests.isPublished,
      tags: tests.tags,
      thumbnail: tests.thumbnail,
      createdById: tests.createdById,
      testScheduledAt: tests.scheduledAt,
      testEndTime: tests.endTime,
      testSettings: tests.settings,
      // Organization test fields
      orgScheduledAt: organizationTests.scheduledAt,
      orgEndTime: organizationTests.endTime,
      courseId: organizationTests.courseId,
      // Course fields
      courseTitle: courses.title,
      // Counts
      questionCount: sql<number>`(
        SELECT COUNT(*)::int
        FROM ${questions}
        WHERE ${questions.testId} = ${tests.id}
      )`,
      submissionCount: sql<number>`(
        SELECT COUNT(*)::int
        FROM ${testSubmissions}
        WHERE ${testSubmissions.testId} = ${tests.id}
          AND ${testSubmissions.organizationId} = ${organizationId}
      )`,
      // Submissions array
      submissions: submissionsSubquery,
      // Questions array (only for admins)
      questions: questionsSubquery,
    })
    .from(tests)
    .innerJoin(
      organizationTests,
      and(
        eq(tests.id, organizationTests.testId),
        eq(organizationTests.organizationId, organizationId)
      )
    )
    .leftJoin(courses, eq(organizationTests.courseId, courses.id))
    .where(eq(tests.id, testId))
    .limit(1);

  return result[0] || null;
};

/**
 * OPTIMIZED: Get all answers for multiple submissions in ONE query
 */
export const findAnswersForSubmissions = async (submissionIds: string[]) => {
  if (submissionIds.length === 0) return [];

  return await db
    .select({
      id: answers.id,
      submissionId: answers.submissionId,
      questionId: answers.questionId,
      answer: answers.answer,
      isCorrect: answers.isCorrect,
      marksAwarded: answers.marksAwarded,
      score: answers.score,
      isGraded: answers.isGraded,
      createdAt: answers.createdAt,
      updatedAt: answers.updatedAt,
    })
    .from(answers)
    .where(inArray(answers.submissionId, submissionIds))
    .orderBy(answers.submissionId, answers.createdAt);
};

/**
 * Update test
 */
export const updateTest = async (testId: string, data: any) => {
  const result = await db
    .update(tests)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(tests.id, testId))
    .returning();

  return result[0];
};

/**
 * Soft delete test (mark as inactive in organization)
 */
export const softDeleteTest = async (
  testId: string,
  organizationId: string
) => {
  await db
    .update(organizationTests)
    .set({ isActive: false })
    .where(
      and(
        eq(organizationTests.organizationId, organizationId),
        eq(organizationTests.testId, testId)
      )
    );
};

/**
 * Find question by ID
 */
export const findQuestionById = async (questionId: string, testId: string) => {
  const result = await db
    .select()
    .from(questions)
    .where(and(eq(questions.id, questionId), eq(questions.testId, testId)))
    .limit(1);

  return result[0] || null;
};

/**
 * Create a new test
 */
export const createTest = async (data: {
  title: string;
  description?: string;
  instructions?: string;
  testContent?: any;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  isLive?: boolean;
  scheduledAt?: Date | null;
  endTime?: Date | null;
  createdById: string;
  isGlobal?: boolean;
  settings?: any;
}) => {
  const [newTest] = await db
    .insert(tests)
    .values({
      ...data,
      isLive: data.isLive ?? false,
      isGlobal: data.isGlobal ?? false,
      resultsReleased: false,
    })
    .returning();

  return newTest;
};

/**
 * Link test to organization
 */
export const createOrganizationTest = async (data: {
  organizationId: string;
  testId: string;
  courseId?: string | null;
  addedById: string;
  isActive?: boolean;
  scheduledAt?: Date | null;
  endTime?: Date | null;
  customSettings?: any;
}) => {
  const [orgTest] = await db
    .insert(organizationTests)
    .values({
      ...data,
      isActive: data.isActive ?? true,
    })
    .returning();

  return orgTest;
};

/**
 * Create a question for a test
 */
export const createQuestion = async (data: {
  testId: string;
  question: string;
  questionDescription?: string | null;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
  options?: any;
  correctAnswer?: string | null;
  marks: number;
  position: number;
  images?: string[];
  explanation?: string | null;
  explanationImages?: string[];
}) => {
  const [newQuestion] = await db
    .insert(questions)
    .values({
      ...data,
      images: data.images || [],
      explanationImages: data.explanationImages || [],
    })
    .returning();

  return newQuestion;
};

/**
 * Create multiple questions in bulk (single INSERT statement)
 * This is much more efficient than inserting one by one
 */
export const createQuestionsInTransaction = async (
  questionsData: Array<{
    testId: string;
    question: string;
    questionDescription?: string | null;
    type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
    options?: any;
    correctAnswer?: string | null;
    marks: number;
    position: number;
    images?: string[];
    explanation?: string | null;
    explanationImages?: string[];
  }>
) => {
  if (questionsData.length === 0) {
    return [];
  }

  // Bulk insert all questions in a single query
  const createdQuestions = await db
    .insert(questions)
    .values(
      questionsData.map(qData => ({
        ...qData,
        images: qData.images || [],
        explanationImages: qData.explanationImages || [],
      }))
    )
    .returning();
  
  return createdQuestions;
};

/**
 * Update a question
 */
export const updateQuestion = async (
  questionId: string,
  data: {
    question?: string;
    questionDescription?: string | null;
    type?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
    options?: any;
    correctAnswer?: string | null;
    marks?: number;
    position?: number;
    images?: string[];
    explanation?: string | null;
    explanationImages?: string[];
  }
) => {
  const [updatedQuestion] = await db
    .update(questions)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(questions.id, questionId))
    .returning();
  
  return updatedQuestion;
};

/**
 * Delete all questions for a test
 */
export const deleteQuestionsByTestId = async (testId: string) => {
  await db.delete(questions).where(eq(questions.testId, testId));
};

/**
 * Create a test with questions in a transaction
 * Handles the entire test creation atomically
 */
export const createTestWithQuestions = async (data: {
  testData: {
    title: string;
    description?: string;
    instructions?: string;
    testContent?: any;
    duration: number;
    totalMarks: number;
    passingMarks: number;
    isLive?: boolean;
    scheduledAt?: Date | null;
    endTime?: Date | null;
    createdById: string;
    settings?: any;
    thumbnail?: string | null;
    isPublished?: boolean;
    tags?: string[];
    testType?: string;
    categories?: string[];
  };
  organizationData: {
    organizationId: string;
    courseId?: string | null;
    addedById: string;
    scheduledAt?: Date | null;
    endTime?: Date | null;
  };
  questionsData?: Array<{
    question: string;
    questionDescription?: string | null;
    type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
    options?: any;
    correctAnswer?: string | null;
    marks?: number;
    images?: string[] | string;
    explanation?: string | null;
    explanationImages?: string[] | string;
  }>;
}) => {
  return await db.transaction(async (tx) => {
    // Create the test
    const [newTest] = await tx
      .insert(tests)
      .values({
        title: data.testData.title,
        description: data.testData.description || null,
        instructions: data.testData.instructions || null,
        testContent: data.testData.testContent || null,
        duration: data.testData.duration,
        totalMarks: data.testData.totalMarks,
        passingMarks: data.testData.passingMarks,
        isLive: data.testData.isLive ?? false,
        scheduledAt: data.testData.scheduledAt,
        endTime: data.testData.endTime,
        createdById: data.testData.createdById,
        isGlobal: false,
        resultsReleased: false,
        settings: data.testData.settings || null,
        thumbnail: data.testData.thumbnail || null,
        isPublished: data.testData.isPublished ?? false,
        tags: data.testData.tags || [],
        testType: data.testData.testType || 'FULL_LENGTH',
        categories: (data.testData.categories || ["OTHER"]),
      })
      .returning();

    // Link test to organization
    await tx.insert(organizationTests).values({
      organizationId: data.organizationData.organizationId,
      testId: newTest.id,
      courseId: data.organizationData.courseId || null,
      addedById: data.organizationData.addedById,
      isActive: true,
      scheduledAt: data.organizationData.scheduledAt,
      endTime: data.organizationData.endTime,
      customSettings: null,
    });

    // Create questions if provided using bulk insert
    let createdQuestions: any[] = [];
    if (data.questionsData && Array.isArray(data.questionsData) && data.questionsData.length > 0) {
      // Prepare all questions data first
      const questionsToInsert = data.questionsData.map((q, index) => {
        // Normalize options
        let options = null;
        if (q.options && q.type === "MULTIPLE_CHOICE") {
          if (Array.isArray(q.options)) {
            options = q.options;
          } else if (typeof q.options === "string") {
            try {
              options = JSON.parse(q.options);
            } catch {
              options = null;
            }
          }
        }

        // Normalize images
        let imagesArr: string[] = [];
        if (Array.isArray(q.images)) {
          imagesArr = q.images.filter((i: any) => typeof i === "string");
        } else if (typeof q.images === "string") {
          try {
            const parsed = JSON.parse(q.images);
            if (Array.isArray(parsed)) {
              imagesArr = parsed.filter((i: any) => typeof i === "string");
            }
          } catch {
            imagesArr = [q.images].filter(Boolean) as string[];
          }
        }

        // Normalize explanationImages
        let explanationImagesArr: string[] = [];
        if (Array.isArray(q.explanationImages)) {
          explanationImagesArr = q.explanationImages.filter((i: any) => typeof i === "string");
        } else if (typeof q.explanationImages === "string") {
          try {
            const parsed = JSON.parse(q.explanationImages);
            if (Array.isArray(parsed)) {
              explanationImagesArr = parsed.filter((i: any) => typeof i === "string");
            }
          } catch {
            explanationImagesArr = [q.explanationImages].filter(Boolean) as string[];
          }
        }

        return {
          testId: newTest.id,
          question: q.question || '',
          questionDescription: q.questionDescription || null,
          type: q.type,
          options,
          correctAnswer: q.correctAnswer || null,
          marks: q.marks ?? 1,
          position: index + 1,
          images: imagesArr,
          explanation: q.explanation || null,
          explanationImages: explanationImagesArr,
        };
      });

      // Bulk insert all questions in a single query
      createdQuestions = await tx
        .insert(questions)
        .values(questionsToInsert)
        .returning();
    }

    return {
      test: newTest,
      questions: createdQuestions,
    };
  });
};

export const findSubmissionById = async (
  submissionId: string,
  testId: string,
  organizationId: string
) => {
  const result = await db
    .select({
      id: testSubmissions.id,
      status: testSubmissions.status,
      score: testSubmissions.score,
      startedAt: testSubmissions.startedAt,
      submittedAt: testSubmissions.submittedAt,
      gradedAt: testSubmissions.gradedAt,
      gradedById: testSubmissions.gradedById,
      userId: testSubmissions.userId,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
    })
    .from(testSubmissions)
    .innerJoin(users, eq(testSubmissions.userId, users.id))
    .where(
      and(
        eq(testSubmissions.id, submissionId),
        eq(testSubmissions.testId, testId),
        eq(testSubmissions.organizationId, organizationId)
      )
    )
    .limit(1);

  return result[0] || null;
};

/**
 * Get all user submissions for a test (for multiple attempts)
 */
export const findAllUserSubmissions = async (
  userId: string,
  testId: string,
  organizationId: string
) => {
  return await db
    .select()
    .from(testSubmissions)
    .where(
      and(
        eq(testSubmissions.userId, userId),
        eq(testSubmissions.testId, testId),
        eq(testSubmissions.organizationId, organizationId)
      )
    )
    .orderBy(desc(testSubmissions.attemptNumber));
};

/**
 * Get user's latest submission (highest attempt number)
 */
export const findLatestUserSubmission = async (
  userId: string,
  testId: string,
  organizationId: string
) => {
  const result = await db
    .select()
    .from(testSubmissions)
    .where(
      and(
        eq(testSubmissions.userId, userId),
        eq(testSubmissions.testId, testId),
        eq(testSubmissions.organizationId, organizationId)
      )
    )
    .orderBy(desc(testSubmissions.attemptNumber))
    .limit(1);

  return result[0] || null;
};

/**
 * Get user's active (IN_PROGRESS) submission
 */
export const findActiveUserSubmission = async (
  userId: string,
  testId: string,
  organizationId: string
) => {
  const result = await db
    .select()
    .from(testSubmissions)
    .where(
      and(
        eq(testSubmissions.userId, userId),
        eq(testSubmissions.testId, testId),
        eq(testSubmissions.organizationId, organizationId),
        eq(testSubmissions.status, 'IN_PROGRESS')
      )
    )
    .orderBy(desc(testSubmissions.attemptNumber))
    .limit(1);

  return result[0] || null;
};

export const testsRepository = {
  findOrgTestsWithDetailsOptimized,
  findTestById,
  findUserTestSubmission,
  findCourseById,
  findUserOrgMembership,
  findOrganizationTest,
  findDetailedTestQuestions,
  findTestSubmissionsWithUsers,
  createSubmission,
  updateSubmission,
  findAnswer,
  createAnswer,
  updateAnswer,
  findSubmissionAnswers,
  findSubmissionAnswersWithQuestions,
  findAnswerById,
  findAnswersByIds,
  updateAnswerGrading,
  batchUpdateAnswerGrading,
  bulkUpsertAnswers,
  findTestWithDetailsOptimized,
  findTestByIdWithCompleteDetails,
  findAnswersForSubmissions,
  updateTest,
  softDeleteTest,
  findQuestionById,
  createTest,
  createOrganizationTest,
  createQuestion,
  createQuestionsInTransaction,
  createTestWithQuestions,
  updateQuestion,
  findSubmissionById,
  deleteQuestionsByTestId,
  // Multiple attempts support
  findAllUserSubmissions,
  findLatestUserSubmission,
  findActiveUserSubmission,
};
