import { questionTypeEnum, submissionStatusEnum } from "../db/schema";
import { testsRepository } from "./tests.repository";
import {
  canViewAllSubmissions,
  hasPermission,
  Permission,
} from "../utils/permissions";
import { isQuestionTypeAutoGradable } from "../utils/question";
import { TestSettings, DEFAULT_TEST_SETTINGS } from "../types/test-settings";

/**
 * Tests Service
 * Contains business logic for test operations
 */

export enum OrganizationRole {
  ADMIN = "ADMIN",
  TEACHER = "TEACHER",
  STUDENT = "STUDENT",
}

type OrganizationRoleType = "ADMIN" | "TEACHER" | "STUDENT";

/**
 * Get user's role in a specific organization
 * Helper function to fetch organization-specific role
 */
export const getUserOrganizationRole = async (
  userId: string,
  organizationId: string,
): Promise<string> => {
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  return (membership?.role as string) || OrganizationRole.STUDENT;
};

/**
 * Get all tests for a user's active organization
 * OPTIMIZED: Uses JOINs to fetch all data in minimal queries
 */
export const getOrganizationTests = async (
  userId: string,
  organizationId: string,
  filters?: {
    status?:
      | (typeof submissionStatusEnum.enumValues)[number]
      | "PENDING"
      | "ALL";
    courseId?: string;
    isLive?: boolean;
    search?: string;
    testType?: string;
    categories?: string[];
  },
  pagination?: {
    page: number;
    limit: number;
  },
) => {
  // pagination
  const page = pagination?.page ?? 1;
  const limit = pagination?.limit ?? 25;

  // Get user's role in the organization
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canViewAll = canViewAllSubmissions(userRole);

  // OPTIMIZED: Get tests with filters applied at DATABASE level (not in-memory)
  // This uses SQL WHERE clauses and indexes for better performance on large datasets
  const testsData = await testsRepository.findOrgTestsWithDetailsOptimized(
    organizationId,
    userId,
    canViewAll,
    {
      search: filters?.search,
      courseId: filters?.courseId,
      isLive: filters?.isLive,
      testType: filters?.testType,
      categories: filters?.categories,
    }
  );

  if (testsData.length === 0) {
    return {
      data: [],
      meta: {
        page,
        limit,
        totalItems: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
      userRole,
      canViewAll,
    };
  }

  // OPTIMIZED: Submissions are now included in testsData from the single query
  // No need for separate submission fetching - data already includes submissions based on role

  // Build test objects with all related data
  const testsWithDetails = testsData.map((testData) => {
    // Parse submissions from JSONB (they come as stringified JSON from the subquery)
    const submissions = typeof testData.submissions === 'string'
      ? JSON.parse(testData.submissions)
      : (Array.isArray(testData.submissions) ? testData.submissions : []);

    return {
      test: {
        id: testData.testId,
        title: testData.title,
        description: testData.description,
        instructions: testData.instructions,
        testContent: testData.testContent || null,
        duration: testData.duration,
        totalMarks: testData.totalMarks,
        passingMarks: testData.passingMarks,
        isLive: testData.isLive,
        scheduledAt: testData.testScheduledAt,
        endTime: testData.testEndTime,
        resultsReleased: testData.resultsReleased,
        isPublished: testData.isPublished,
        tags: testData.tags,
        testType: testData.testType,
        categories: testData.categories,
        thumbnail: testData.thumbnail,
        createdById: testData.createdById,
        settings: testData.testSettings,
        createdAt: testData.testCreatedAt,
      },
      orgTest: {
        id: testData.orgTestId,
        scheduledAt: testData.scheduledAt,
        endTime: testData.endTime,
        customSettings: testData.customSettings,
        courseId: testData.courseId,
      },
      course: testData.courseId
        ? {
            id: testData.courseId,
            title: testData.courseTitle,
            description: testData.courseDescription,
          }
        : null,
      submissions,
      questionCount: testData.questionCount,
      submissionCount: testData.submissionCount,
    };
  });

  // Filter unpublished tests: only show to creator
  // Published tests (isPublished = true) are visible to everyone
  // Unpublished tests (isPublished = false) are only visible to their creator
  let validTests = testsWithDetails.filter((item) => {
    return (
      item.test.isPublished || item.test.createdById === userId || canViewAll
    );
  });

  // Apply status filter if provided (requires submission data, so done in-memory)
  // All other filters (search, courseId, isLive, testType, categories) are now handled at database level
  if (filters?.status) {
    validTests = validTests.filter((item) => {
      switch (filters.status) {
        case "SUBMITTED":
        case "GRADED":
          // User has submitted the test
          return item.submissions.some(
            (sub: any) =>
              sub.userId === userId &&
              (sub.status === "SUBMITTED" || sub.status === "GRADED")
          );
        case "IN_PROGRESS":
          // User has started but not submitted
          return item.submissions.some(
            (sub: any) =>
              sub.userId === userId && sub.status === "IN_PROGRESS"
          );
        case "PENDING":
          // User hasn't started yet
          return !item.submissions.some((sub: any) => sub.userId === userId);
        case "ALL":
        default:
          return true;
      }
    });
  }
  // pagination filters
  const totalItems = validTests.length;
  const totalPages = Math.ceil(totalItems / limit);
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  const paginatedTests = validTests.slice(startIndex, endIndex);

  return {
    data: paginatedTests.map((item) => ({
      id: item.test.id,
      title: item.test.title,
      description: item.test.description,
      instructions: item.test.instructions,
      testContent: item.test.testContent, 
      duration: item.test.duration,
      totalMarks: item.test.totalMarks,
      passingMarks: item.test.passingMarks,
      isLive: item.test.isLive,
      scheduledAt: item.orgTest.scheduledAt || item.test.scheduledAt,
      endTime: item.orgTest.endTime || item.test.endTime,
      resultsReleased: item.test.resultsReleased,
      isPublished: item.test.isPublished,
      tags: item.test.tags,
      testType: item.test.testType,
      categories: item.test.categories,
      thumbnail: item.test.thumbnail,
      createdAt: item.test.createdAt,
      settings: {
        ...(typeof item.test.settings === "object" && item.test.settings
          ? item.test.settings
          : {}),
        ...(typeof item.orgTest.customSettings === "object" &&
        item.orgTest.customSettings
          ? item.orgTest.customSettings
          : {}),
      },
      courseId: item.orgTest.courseId,
      course: item.course,
      submissions: item.submissions.map((sub: any) => ({
        id: sub.id,
        status: sub.status,
        score: sub.score,
        startedAt: sub.startedAt,
        submittedAt: sub.submittedAt,
        gradedById: sub.gradedById,
        gradedAt: sub.gradedAt,
        userId: sub.userId,
        ...(canViewAll && {
          user: {
            firstName: sub.firstName,
            lastName: sub.lastName,
            email: sub.email,
          },
        }),
      })),
      _count: {
        questions: item.questionCount,
        submissions: item.submissionCount,
      },
    })),
    meta: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
    userRole,
    canViewAll,
  };
};

/**
 * Get test by ID with details
 * OPTIMIZED: Single database query with joins and subqueries for all data
 */
export const getTestById = async (
  userId: string,
  testId: string,
  organizationId: string,
) => {
  // Get user's role
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canViewAll = canViewAllSubmissions(userRole);

  // OPTIMIZED: Get complete test details with counts and submissions in ONE query
  const testDetails = await testsRepository.findTestByIdWithCompleteDetails(
    testId,
    organizationId,
    userId,
    canViewAll,
  );

  if (!testDetails) return null;

  // Check if user has access to this test (published tests or user is creator/admin/teacher)
  if (
    !testDetails.isPublished &&
    testDetails.createdById !== userId &&
    !canViewAll
  ) {
    return null; // Hide unpublished test from non-creators who aren't admins/teachers
  }

  // Parse submissions from JSONB (they come as stringified JSON from the subquery)
  const submissions = typeof testDetails.submissions === 'string'
    ? JSON.parse(testDetails.submissions)
    : (Array.isArray(testDetails.submissions) ? testDetails.submissions : []);

  return {
    id: testDetails.testId,
    title: testDetails.title,
    description: testDetails.description,
    instructions: testDetails.instructions,
    duration: testDetails.duration,
    totalMarks: testDetails.totalMarks,
    passingMarks: testDetails.passingMarks,
    isLive: testDetails.isLive,
    scheduledAt: testDetails.testScheduledAt,
    endTime: testDetails.testEndTime,
    submissions,
    resultsReleased: testDetails.resultsReleased,
    isPublished: testDetails.isPublished,
    tags: testDetails.tags,
    thumbnail: testDetails.thumbnail,
    createdById: testDetails.createdById,
    settings: testDetails.testSettings,
    organizationTest: {
      scheduledAt: testDetails.orgScheduledAt,
      endTime: testDetails.orgEndTime,
    },
    course: testDetails.courseId
      ? {
          id: testDetails.courseId,
          title: testDetails.courseTitle,
        }
      : null,
    userRole,
    canViewAll,
    questions: testDetails.questions,
    testContent: testDetails.testContent,
    _count: {
      questions: testDetails.questionCount,
      submissions: testDetails.submissionCount,
    },
  };
};

/**
 * Start a test (create submission)
 * REFACTORED: Supports multiple attempts based on test settings
 */
export const startTest = async (
  userId: string,
  testId: string,
  organizationId: string,
) => {
  // Verify test exists and is accessible
  const organizationTest = await testsRepository.findOrganizationTest(
    testId,
    organizationId,
  );
  if (!organizationTest) {
    throw new Error("Test not found or access denied");
  }

  // Get test details
  const test = await testsRepository.findTestById(testId);
  if (!test) {
    throw new Error("Test not found");
  }

  // Check if test is published or user is creator
  if (!test.isPublished && test.createdById !== userId) {
    throw new Error("Test not found or access denied");
  }

  // Parse test settings with defaults
  const testSettings: TestSettings = {
    ...DEFAULT_TEST_SETTINGS,
    ...((test.settings as TestSettings) || {}),
  };

  // Check if test is live and within time window
  if (test.isLive) {
    const now = new Date();
    if (
      organizationTest.scheduledAt &&
      new Date(organizationTest.scheduledAt) > now
    ) {
      throw new Error("Test has not started yet");
    }
    if (organizationTest.endTime && new Date(organizationTest.endTime) < now) {
      throw new Error("Test has ended");
    }
  }

  // Get all user's previous submissions for this test
  const allSubmissions = await testsRepository.findAllUserSubmissions(
    userId,
    testId,
    organizationId,
  );

  // Check if user has an active (IN_PROGRESS) submission
  const activeSubmission = allSubmissions.find(
    (sub) => sub.status === "IN_PROGRESS",
  );

  if (activeSubmission) {
    // Resume existing active submission
    const testQuestions =
      await testsRepository.findDetailedTestQuestions(testId);
    const questionsWithoutAnswers = testQuestions.map(
      ({ correctAnswer, ...rest }) => rest,
    );

    // Get course info if available
    let courseInfo = null;
    if (organizationTest.courseId) {
      courseInfo = await testsRepository.findCourseById(
        organizationTest.courseId,
      );
    }

    return {
      test: {
        ...test,
        scheduledAt: organizationTest.scheduledAt,
        endTime: organizationTest.endTime,
        questions: questionsWithoutAnswers,
        course: courseInfo,
      },
      submission: {
        id: activeSubmission.id,
        attemptNumber: activeSubmission.attemptNumber,
        status: activeSubmission.status,
        startedAt: activeSubmission.startedAt,
      },
      message: "Resuming existing attempt",
    };
  }

  // Check if user can start a new attempt
  const completedSubmissions = allSubmissions.filter(
    (sub) => sub.status === "SUBMITTED" || sub.status === "GRADED",
  );

  if (completedSubmissions.length > 0) {
    // User has completed at least one attempt
    if (!testSettings.allowMultipleAttempts) {
      throw new Error(
        "Test already completed. Multiple attempts are not allowed for this test.",
      );
    }

    // Check max attempts limit
    if (
      testSettings.maxAttempts !== null &&
      testSettings.maxAttempts !== undefined &&
      completedSubmissions.length >= testSettings.maxAttempts
    ) {
      throw new Error(
        `Maximum number of attempts (${testSettings.maxAttempts}) reached`,
      );
    }

    // Check cooldown period
    if (testSettings.cooldownPeriod) {
      const lastSubmission = completedSubmissions[0]; // Already sorted by attempt number desc
      if (lastSubmission.submittedAt) {
        const cooldownEndTime = new Date(
          lastSubmission.submittedAt.getTime() +
            testSettings.cooldownPeriod * 60 * 1000,
        );
        if (new Date() < cooldownEndTime) {
          const minutesRemaining = Math.ceil(
            (cooldownEndTime.getTime() - new Date().getTime()) / (60 * 1000),
          );
          throw new Error(
            `Please wait ${minutesRemaining} minute(s) before starting a new attempt`,
          );
        }
      }
    }
  }

  // Calculate next attempt number
  const nextAttemptNumber =
    allSubmissions.length > 0
      ? Math.max(...allSubmissions.map((s) => s.attemptNumber)) + 1
      : 1;

  // Create new submission
  const submission = await testsRepository.createSubmission({
    testId,
    userId,
    organizationId,
    attemptNumber: nextAttemptNumber,
    status: "IN_PROGRESS",
    totalMarks: test.totalMarks,
    startedAt: new Date(),
  });

  // Get questions (without correct answers)
  const testQuestions = await testsRepository.findDetailedTestQuestions(testId);
  const questionsWithoutAnswers = testQuestions.map(
    ({ correctAnswer, ...rest }) => rest,
  );

  // Get course info if available
  let courseInfo = null;
  if (organizationTest.courseId) {
    courseInfo = await testsRepository.findCourseById(
      organizationTest.courseId,
    );
  }

  return {
    test: {
      ...test,
      scheduledAt: organizationTest.scheduledAt,
      endTime: organizationTest.endTime,
      questions: questionsWithoutAnswers,
      course: courseInfo,
    },
    submission: {
      id: submission.id,
      attemptNumber: submission.attemptNumber,
      status: submission.status,
      startedAt: submission.startedAt,
    },
    message:
      nextAttemptNumber > 1
        ? `Starting attempt ${nextAttemptNumber}`
        : "Starting test",
    previousAttempts: testSettings.showPreviousAttempts
      ? completedSubmissions.length
      : undefined,
  };
};

/**
 * Save or update an answer
 * REFACTORED: Accepts submissionId to support multiple attempts
 */
export const saveAnswer = async (
  userId: string,
  testId: string,
  organizationId: string,
  questionId: string,
  answer: string,
  submissionId?: string, // Optional: if provided, use it; otherwise find active submission
) => {
  let submission;

  if (submissionId) {
    // Use provided submissionId
    submission = await testsRepository.findSubmissionById(
      submissionId,
      testId,
      organizationId,
    );
    if (!submission) {
      throw new Error("Submission not found");
    }
    // Verify the submission belongs to the user
    if (submission.userId !== userId) {
      throw new Error("Unauthorized: Submission does not belong to you");
    }
  } else {
    // Fallback: Find active submission (backward compatibility)
    submission = await testsRepository.findActiveUserSubmission(
      userId,
      testId,
      organizationId,
    );
    if (!submission) {
      throw new Error(
        "No active test submission found. Please start the test first.",
      );
    }
  }

  if (submission.status !== "IN_PROGRESS") {
    throw new Error("Cannot modify answers for a submitted test");
  }

  // Verify question belongs to this test
  const question = await testsRepository.findQuestionById(questionId, testId);
  if (!question) {
    throw new Error("Question not found or does not belong to this test");
  }

  // Check if answer already exists
  const existingAnswer = await testsRepository.findAnswer(
    submission.id,
    questionId,
  );

  let savedAnswer;
  if (existingAnswer) {
    savedAnswer = await testsRepository.updateAnswer(existingAnswer.id, {
      answer: answer.toString(),
      updatedAt: new Date(),
    });
  } else {
    savedAnswer = await testsRepository.createAnswer({
      submissionId: submission.id,
      questionId,
      answer: answer.toString(),
    });
  }

  return savedAnswer;
};

/**
 * Submit final test answers
 * OPTIMIZED: Uses bulk upsert for all answers in a single database operation
 * REFACTORED: Accepts submissionId to support multiple attempts
 */
export const submitTest = async (
  userId: string,
  testId: string,
  organizationId: string,
  submittedAnswers: Array<{ questionId: string; answer: string }>,
  submissionId?: string, // Optional: if provided, use it; otherwise find active submission
) => {
  // Get the test
  const test = await testsRepository.findTestById(testId);
  if (!test) {
    throw new Error("Test not found");
  }

  let submission;

  if (submissionId) {
    // Use provided submissionId
    submission = await testsRepository.findSubmissionById(
      submissionId,
      testId,
      organizationId,
    );
    if (!submission) {
      throw new Error("Submission not found");
    }
    // Verify the submission belongs to the user
    if (submission.userId !== userId) {
      throw new Error("Unauthorized: Submission does not belong to you");
    }
  } else {
    // Fallback: Find active submission (backward compatibility)
    submission = await testsRepository.findActiveUserSubmission(
      userId,
      testId,
      organizationId,
    );
    if (!submission) {
      throw new Error("No active test submission found");
    }
  }

  if (submission.status === "SUBMITTED" || submission.status === "GRADED") {
    throw new Error("Test has already been submitted");
  }

  // Get all questions with correct answers
  const testQuestions = await testsRepository.findDetailedTestQuestions(testId);

  // Create a map for quick question lookup
  const questionsMap = new Map(testQuestions.map((q) => [q.id, q]));

  // Check if ALL questions are auto-gradable
  const allQuestionsAutoGradable = testQuestions.every((q) =>
    isQuestionTypeAutoGradable(q.type),
  );

  // Process all answers and prepare bulk data
  let totalScore = 0;
  const now = new Date();
  const answersToUpsert = [];

  for (const submittedAnswer of submittedAnswers) {
    const { questionId, answer } = submittedAnswer;

    const question = questionsMap.get(questionId);
    if (!question) continue; // Skip if question not found

    let isCorrect = false;
    let marksAwarded = 0;
    let isGraded = false;
    let locked = false;
    let gradedAt = null;
    let gradedById = null;

    // Auto-grade if question type supports it
    if (isQuestionTypeAutoGradable(question.type)) {
      isCorrect =
        answer.toString().trim() === question.correctAnswer?.toString().trim();
      marksAwarded = isCorrect ? question.marks : 0;
      isGraded = true;
      locked = true; // Lock auto-graded answers
      gradedAt = now;
      gradedById = userId; // System/user submitted, so marked as graded by them
      totalScore += marksAwarded;
    }

    answersToUpsert.push({
      submissionId: submission.id,
      questionId,
      answer: answer.toString(),
      isCorrect,
      marksAwarded,
      score: marksAwarded,
      isGraded,
      gradedAt,
      gradedById,
      locked,
    });
  }

  // OPTIMIZED: Bulk upsert all answers in ONE database operation
  const savedAnswers = await testsRepository.bulkUpsertAnswers(answersToUpsert);

  // Determine submission status and update data
  let submissionStatus: "SUBMITTED" | "GRADED" = "SUBMITTED";
  let submissionGradedAt = null;
  let submissionGradedById = null;

  // If ALL questions are auto-gradable, mark submission as GRADED
  if (allQuestionsAutoGradable) {
    submissionStatus = "GRADED";
    submissionGradedAt = now;
    submissionGradedById = userId;
  }

  // Update submission with final score and status
  const updatedSubmission = await testsRepository.updateSubmission(
    submission.id,
    {
      status: submissionStatus,
      score: totalScore,
      submittedAt: now,
      gradedAt: submissionGradedAt,
      gradedById: submissionGradedById,
    },
  );

  return {
    submission: updatedSubmission,
    gradedAnswers: savedAnswers.map((a) => ({
      questionId: a.questionId,
      answer: a.answer,
      isCorrect: a.isCorrect,
      marksAwarded: a.marksAwarded,
      isGraded: a.isGraded,
      locked: a.locked,
    })),
    allAutoGraded: allQuestionsAutoGradable,
    autoGradedCount: savedAnswers.filter((a) => a.isGraded).length,
    manualGradingRequired: !allQuestionsAutoGradable,
  };
};



/**
 * Get test results leaderboard (Admin/Teacher only)
 * Returns ranked list of students with their scores and performance metrics
 * Used for reviewing overall test performance and identifying top performers
 */
export const getTestResults = async (
  userId: string,
  testId: string,
  organizationId: string,
) => {
  // Check user permissions
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canViewResults = canViewAllSubmissions(userRole);

  if (!canViewResults) {
    throw new Error(
      "ACCESS_DENIED: Only admins and teachers can view test results.",
    );
  }

  // Verify test belongs to organization
  const testDetails = await testsRepository.findTestWithDetailsOptimized(
    testId,
    organizationId,
  );

  if (!testDetails) {
    throw new Error("Test not found or access denied");
  }

  // Get all submissions with user details
  const submissions = await testsRepository.findTestSubmissionsWithUsers(
    testId,
    organizationId,
  );

  // Calculate statistics and rank students
  const submittedSubmissions = submissions.filter(
    (sub) => sub.status === "SUBMITTED" || sub.status === "GRADED",
  );

  const totalSubmissions = submissions.length;
  const completedSubmissions = submittedSubmissions.length;
  const averageScore =
    completedSubmissions > 0
      ? submittedSubmissions.reduce((sum, sub) => sum + (sub.score || 0), 0) /
        completedSubmissions
      : 0;

  const passedCount = submittedSubmissions.filter(
    (sub) => (sub.score || 0) >= testDetails.passingMarks,
  ).length;

  const failedCount = completedSubmissions - passedCount;

  // Build ranked results
  const rankedResults = submissions
    .map((sub) => ({
      submissionId: sub.id,
      status: sub.status,
      score: sub.score || 0,
      percentage:
        testDetails.totalMarks > 0
          ? ((sub.score || 0) / testDetails.totalMarks) * 100
          : 0,
      passed: (sub.score || 0) >= testDetails.passingMarks,
      startedAt: sub.startedAt,
      submittedAt: sub.submittedAt,
      timeTaken:
        sub.startedAt && sub.submittedAt
          ? Math.floor(
              (new Date(sub.submittedAt).getTime() -
                new Date(sub.startedAt).getTime()) /
                1000 /
                60,
            ) // minutes
          : null,
      student: {
        id: sub.userId,
        firstName: sub.firstName,
        lastName: sub.lastName,
        email: sub.email,
        fullName: `${sub.firstName} ${sub.lastName}`,
      },
    }))
    .sort((a, b) => {
      // Sort by score (descending), then by submission time (ascending)
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (a.submittedAt && b.submittedAt) {
        return (
          new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
        );
      }
      return 0;
    })
    .map((result, index) => ({
      ...result,
      rank:
        result.status === "SUBMITTED" || result.status === "GRADED"
          ? index + 1
          : null,
    }));

  return {
    test: {
      id: testDetails.testId,
      title: testDetails.title,
      description: testDetails.description,
      totalMarks: testDetails.totalMarks,
      passingMarks: testDetails.passingMarks,
      duration: testDetails.duration,
      isLive: testDetails.isLive,
      resultsReleased: testDetails.resultsReleased,
      scheduledAt: testDetails.orgScheduledAt || testDetails.testScheduledAt,
      endTime: testDetails.orgEndTime || testDetails.testEndTime,
      course: testDetails.courseId
        ? {
            id: testDetails.courseId,
            title: testDetails.courseTitle,
          }
        : null,
    },
    statistics: {
      totalStudents: totalSubmissions,
      completedSubmissions,
      inProgressSubmissions: totalSubmissions - completedSubmissions,
      averageScore: Math.round(averageScore * 100) / 100,
      averagePercentage:
        testDetails.totalMarks > 0
          ? Math.round((averageScore / testDetails.totalMarks) * 10000) / 100
          : 0,
      passedCount,
      failedCount,
      passRate:
        completedSubmissions > 0
          ? Math.round((passedCount / completedSubmissions) * 10000) / 100
          : 0,
      highestScore:
        submittedSubmissions.length > 0
          ? Math.max(...submittedSubmissions.map((s) => s.score || 0))
          : 0,
      lowestScore:
        submittedSubmissions.length > 0
          ? Math.min(...submittedSubmissions.map((s) => s.score || 0))
          : 0,
    },
    results: rankedResults,
  };
};

/**
 * Update test (Admin/Teacher only)
 */
export const updateTest = async (
  userId: string,
  testId: string,
  organizationId: string,
  updateData: any,
) => {
  // Get user role
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canEdit = hasPermission(userRole, Permission.EDIT_TEST);

  if (!canEdit) {
    throw new Error("Access denied. Only admins and teachers can edit tests.");
  }

  // Check if test belongs to organization
  const organizationTest = await testsRepository.findOrganizationTest(
    testId,
    organizationId,
  );
  if (!organizationTest) {
    throw new Error("Test not found or access denied");
  }

  const {
    title,
    description,
    instructions,
    duration,
    totalMarks,
    passingMarks,
    isLive,
    settings,
    isPublished,
    thumbnail,
    tags,
    testType,
    categories,
    scheduledAt,
    endTime,
    questions,
  } = updateData;

  // Update test
  const updatedTest = await testsRepository.updateTest(testId, {
    title,
    description,
    instructions,
    duration,
    totalMarks,
    passingMarks,
    isLive,
    settings,
    isPublished,
    thumbnail,
    tags,
    testType,
    categories,
    scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    endTime: endTime ? new Date(endTime) : null,
  });

  // Update questions if provided
  let updatedQuestions: any[] = [];
  if (questions && Array.isArray(questions) && questions.length > 0) {
    // Delete existing questions (CASCADE will handle this efficiently)
    await testsRepository.deleteQuestionsByTestId(testId);

    // Prepare all questions data for bulk insert
    const questionsToInsert = questions.map((q, index) => {
      // Parse options
      let options = q.options || null;
      if (typeof q.options === "string") {
        try {
          options = JSON.parse(q.options);
        } catch {
          options = null;
        }
      }

      // Parse images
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

      // Parse explanationImages
      let explanationImagesArr: string[] = [];
      if (Array.isArray(q.explanationImages)) {
        explanationImagesArr = q.explanationImages.filter(
          (i: any) => typeof i === "string",
        );
      } else if (typeof q.explanationImages === "string") {
        try {
          const parsed = JSON.parse(q.explanationImages);
          if (Array.isArray(parsed)) {
            explanationImagesArr = parsed.filter(
              (i: any) => typeof i === "string",
            );
          }
        } catch {
          explanationImagesArr = [q.explanationImages].filter(
            Boolean,
          ) as string[];
        }
      }

      return {
        testId,
        question: q.question || "",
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

    // Bulk insert all questions in a single database operation
    updatedQuestions =
      await testsRepository.createQuestionsInTransaction(questionsToInsert);
  }

  return {
    test: updatedTest,
    questions: updatedQuestions,
    questionCount: updatedQuestions.length,
  };
};

/**
 * Patch test - partial update (Admin/Teacher only)
 * Allows updating specific test fields without requiring full test data
 */
export const patchTest = async (
  userId: string,
  testId: string,
  organizationId: string,
  patchData: Partial<{
    title: string;
    description: string;
    instructions: string;
    duration: number;
    totalMarks: number;
    passingMarks: number;
    isLive: boolean;
    settings: any;
    scheduledAt: string | Date;
    endTime: string | Date;
    resultsReleased: boolean;
    thumbnail: string;
    isPublished: boolean;
    tags: string[];
  }>,
) => {
  // Get user role
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canEdit = hasPermission(userRole, Permission.EDIT_TEST);

  if (!canEdit) {
    throw new Error("Access denied. Only admins and teachers can edit tests.");
  }

  // Check if test belongs to organization
  const organizationTest = await testsRepository.findOrganizationTest(
    testId,
    organizationId,
  );
  if (!organizationTest) {
    throw new Error("Test not found or access denied");
  }

  // Prepare update data, converting date strings if needed
  const updateData: any = { ...patchData };

  if (updateData.scheduledAt) {
    updateData.scheduledAt = new Date(updateData.scheduledAt);
  }

  if (updateData.endTime) {
    updateData.endTime = new Date(updateData.endTime);
  }

  // Update test with partial data
  const updatedTest = await testsRepository.updateTest(testId, updateData);

  return updatedTest;
};

/**
 * Delete test (Admin/Teacher only)
 */
export const deleteTest = async (
  userId: string,
  testId: string,
  organizationId: string,
) => {
  // Get user role
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canDelete = hasPermission(userRole, Permission.DELETE_TEST);

  if (!canDelete) {
    throw new Error(
      "Access denied. Only admins and teachers can delete tests.",
    );
  }

  // Soft delete by marking as inactive
  await testsRepository.softDeleteTest(testId, organizationId);
};

/**
 * Release test results (Admin/Teacher only)
 * Allows students to see their grades and correct answers
 */
export const releaseTestResults = async (
  userId: string,
  testId: string,
  organizationId: string,
) => {
  // Get user role
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canRelease = canViewAllSubmissions(userRole); // Admin/Teacher only

  if (!canRelease) {
    throw new Error(
      "Access denied. Only admins and teachers can release test results.",
    );
  }

  // Verify test belongs to organization
  const organizationTest = await testsRepository.findOrganizationTest(
    testId,
    organizationId,
  );
  if (!organizationTest) {
    throw new Error("Test not found or access denied");
  }

  // Get current test to check if already released
  const test = await testsRepository.findTestById(testId);
  if (!test) {
    throw new Error("Test not found");
  }

  if (test.resultsReleased) {
    throw new Error("Test results have already been released");
  }

  // Update test to release results
  const updatedTest = await testsRepository.updateTest(testId, {
    resultsReleased: true,
    updatedAt: new Date(),
  });

  return {
    test: updatedTest,
    message:
      "Test results released successfully. Students can now view their grades.",
  };
};

/**
 * Create a new test (Admin/Teacher only)
 */
export const createTest = async (
  userId: string,
  organizationId: string,
  testData: {
    title: string;
    description?: string;
    instructions?: string;
    testContent?: any;
    duration: number;
    totalMarks: number;
    passingMarks: number;
    isLive?: boolean;
    scheduledAt?: string | Date | null;
    endTime?: string | Date | null;
    courseId?: string | null;
    questions?: Array<{
      question: string;
      questionDescription?: string | null;
      type: "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER" | "ESSAY";
      options?: any;
      correctAnswer?: string | null;
      marks?: number;
      images?: string[] | string;
      explanation?: string | null;
      explanationImages?: string[] | string;
    }>;
    settings?: any;
    thumbnail?: string | null;
    isPublished?: boolean;
    tags?: string[];
    testType?: string;
    categories?: string[];
  }
) => {
  // Check user role
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canCreateTest = hasPermission(userRole, Permission.CREATE_TEST);

  if (!canCreateTest) {
    throw new Error(
      "Access denied. Only admins and teachers can create tests.",
    );
  }

  // Validate passing marks
  const passing = Number(testData.passingMarks);
  const total = Number(testData.totalMarks);

  if (isNaN(passing) || passing <= 0) {
    throw new Error("Passing marks must be greater than 0");
  }

  if (!isNaN(total) && passing > total) {
    throw new Error("Passing marks cannot exceed total marks");
  }

  // Call repository to create test with questions in transaction
  const result = await testsRepository.createTestWithQuestions({
    testData: {
      title: testData.title,
      description: testData.description,
      instructions: testData.instructions,
      testContent: testData.testContent || null,
      duration: testData.duration,
      totalMarks: testData.totalMarks,
      passingMarks: testData.passingMarks,
      isLive: testData.isLive ?? false,
      scheduledAt: testData.scheduledAt ? new Date(testData.scheduledAt) : null,
      endTime: testData.endTime ? new Date(testData.endTime) : null,
      createdById: userId,
      settings: testData.settings || null,
      thumbnail: testData.thumbnail || null,
      isPublished: testData.isPublished ?? false,
      tags: testData.tags || [],
      testType: testData.testType || 'FULL_LENGTH',
      categories: testData.categories || [],
    },
    organizationData: {
      organizationId,
      courseId: testData.courseId || null,
      addedById: userId,
      scheduledAt: testData.scheduledAt ? new Date(testData.scheduledAt) : null,
      endTime: testData.endTime ? new Date(testData.endTime) : null,
    },
    questionsData: testData.questions,
  });

  return result;
};

export const getTestSubmissions = async (
  userId: string,
  testId: string,
  organizationId: string,
) => {
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );

  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canViewAll = canViewAllSubmissions(userRole);

  // OPTIMIZED: Get test details with organization test and course in ONE query
  const testDetails = await testsRepository.findTestWithDetailsOptimized(
    testId,
    organizationId,
  );

  if (!testDetails) {
    throw new Error("Test not found");
  }

  const resultsReleased = testDetails.resultsReleased || false;

  // Get submissions based on role
  let submissions;
  if (canViewAll) {
    // Admin/Teacher: Get all submissions with users
    submissions = await testsRepository.findTestSubmissionsWithUsers(
      testId,
      organizationId,
    );
  } else {
    // Student: Get only their own submission
    submissions = await testsRepository.findUserTestSubmission(
      userId,
      testId,
      organizationId,
    );
  }

  // OPTIMIZED: Get all answers for ALL submissions in ONE query instead of N queries
  const submissionIds = submissions.map((sub) => sub.id);
  const allAnswers =
    submissionIds.length > 0
      ? await testsRepository.findAnswersForSubmissions(submissionIds)
      : [];

  // Group answers by submission ID
  const answersBySubmission = allAnswers.reduce(
    (acc, answer) => {
      if (!acc[answer.submissionId]) {
        acc[answer.submissionId] = [];
      }
      acc[answer.submissionId].push(answer);
      return acc;
    },
    {} as Record<string, typeof allAnswers>,
  );

  // Build detailed submissions with pre-fetched answers (no more N queries!)
  const detailedSubmissions = submissions.map((sub: any) => {
    const submissionData: any = {
      id: sub.id,
      status:
        canViewAll || resultsReleased
          ? sub.status
          : sub.status === "GRADED"
            ? "SUBMITTED"
            : sub.status, // Hide "GRADED" status from students
      startedAt: sub.startedAt,
      submittedAt: sub.submittedAt,
      answers: answersBySubmission[sub.id] || [],
      userId: sub.userId,
    };

    // Include user info for admin/teacher view (submissions from findTestSubmissionsWithUsers have user data)
    if (canViewAll && sub.userId) {
      submissionData.user = {
        id: sub.userId,
        firstName: sub.firstName,
        lastName: sub.lastName,
        email: sub.email,
      };
    }

    // Only include score, gradedById, and gradedAt if:
    // - User is admin/teacher, OR
    // - Results are released for students
    if (canViewAll || resultsReleased) {
      submissionData.score = sub.score;
      submissionData.gradedById = sub.gradedById;
      submissionData.gradedAt = sub.gradedAt;
    }

    return submissionData;
  });

  return {
    test: {
      id: testDetails.testId,
      title: testDetails.title,
      description: testDetails.description,
      instructions: testDetails.instructions,
      duration: testDetails.duration,
      totalMarks: testDetails.totalMarks,
      passingMarks: testDetails.passingMarks,
      isLive: testDetails.isLive,
      resultsReleased: testDetails.resultsReleased,
      scheduledAt: testDetails.orgScheduledAt || testDetails.testScheduledAt,
      endTime: testDetails.orgEndTime || testDetails.testEndTime,
      course: testDetails.courseId
        ? {
            id: testDetails.courseId,
            title: testDetails.courseTitle,
          }
        : null,
    },
    submissions: detailedSubmissions,
  };
};

/**
 * Get submission details with answers and questions
 * - If submissionId provided: Get specific submission
 * - If submissionId is 'latest': Get user's latest submission
 * - Authorization: Admin/Teacher can view any, Students only their own
 * - Privacy: Respects resultsReleased flag for showing grades/answers
 */
export const getSubmissionDetail = async (
  userId: string,
  testId: string,
  submissionId: string | 'latest',
  organizationId: string
) => {
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );

  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canViewAll = canViewAllSubmissions(userRole);

  // OPTIMIZED: Get test details with organization test and course in ONE query
  const testDetails = await testsRepository.findTestWithDetailsOptimized(
    testId,
    organizationId,
  );

  if (!testDetails) {
    throw new Error("Test not found");
  }

  // Get submission - either specific ID or user's latest
  let submission;
  if (submissionId === 'latest') {
    // Get user's latest submission (for student resuming test)
    const latestSubmission = await testsRepository.findLatestUserSubmission(
      userId,
      testId,
      organizationId
    );
    
    if (!latestSubmission) {
      throw new Error("SUBMISSION_NOT_FOUND");
    }
    
    // Get full submission details with user info
    submission = await testsRepository.findSubmissionById(
      latestSubmission.id,
      testId,
      organizationId
    );
  } else {
    // Get specific submission by ID
    submission = await testsRepository.findSubmissionById(
      submissionId,
      testId,
      organizationId
    );
  }

  if (!submission) {
    throw new Error("SUBMISSION_NOT_FOUND");
  }

  // 🔐 Authorization: Admin/Teacher can view all, Students can only view their own
  if (!canViewAll && submission.userId !== userId) {
    throw new Error("ACCESS_DENIED");
  }

  // Get test to check if results are released
  const test = await testsRepository.findTestById(testId);
  const resultsReleased = test?.resultsReleased || false;

  // OPTIMIZED: Fetch answers WITH complete question details in ONE query using JOIN
  const answersWithQuestions =
    await testsRepository.findSubmissionAnswersWithQuestions(submissionId);

  // Structure the answers based on role and results released status
  const enrichedAnswers = answersWithQuestions.map((row: any) => {
    const questionDetails: any = {
      id: row.questionId,
      question: row.question,
      questionDescription: row.questionDescription,
      type: row.questionType,
      options: row.questionOptions,
      marks: row.questionMarks,
      position: row.questionPosition,
      images: row.questionImages,
    };

    // For students: only show correctAnswer, explanation and explanationImages if results are released
    // For admin/teacher: always show correctAnswer, explanation and explanationImages
    if (canViewAll || resultsReleased) {
      questionDetails.correctAnswer = row.questionCorrectAnswer;
      questionDetails.explanation = row.questionExplanation;
      questionDetails.explanationImages = row.questionExplanationImages;
    }

    const answerDetails: any = {
      id: row.id,
      submissionId: row.submissionId,
      questionId: row.questionId,
      answer: row.answer,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      question: questionDetails,
    };

    // For students: only show grading details if results are released
    // For admin/teacher: always show grading details
    if (canViewAll || resultsReleased) {
      answerDetails.isCorrect = row.isCorrect;
      answerDetails.marksAwarded = row.marksAwarded;
      answerDetails.score = row.score;
      answerDetails.isGraded = row.isGraded;
      answerDetails.feedback = row.feedback;
      answerDetails.gradedAt = row.gradedAt;
      answerDetails.gradedById = row.gradedById;
    }

    return answerDetails;
  });

  // Build submission object - conditionally include grading fields
  const submissionResponse: any = {
    id: submission.id,
    userId: submission.userId,
    status: submission.status === "GRADED" ? "SUBMITTED" : submission.status, // Hide "GRADED" status from students
    startedAt: submission.startedAt,
    submittedAt: submission.submittedAt,
    user: {
      firstName: submission.firstName,
      lastName: submission.lastName,
      email: submission.email,
    },
  };

  // Only include score, gradedById, and gradedAt if:
  // - User is admin/teacher, OR
  // - Results are released for students
  if (canViewAll || resultsReleased) {
    submissionResponse.status = submission.status;
    submissionResponse.score = submission.score;
    submissionResponse.gradedById = submission.gradedById;
    submissionResponse.gradedAt = submission.gradedAt;
  }

  return {
    test: {
      id: testDetails.testId,
      title: testDetails.title,
      description: testDetails.description,
      instructions: testDetails.instructions,
      duration: testDetails.duration,
      totalMarks: testDetails.totalMarks,
      passingMarks: testDetails.passingMarks,
      isLive: testDetails.isLive,
      resultsReleased: testDetails.resultsReleased,
      scheduledAt: testDetails.orgScheduledAt || testDetails.testScheduledAt,
      endTime: testDetails.orgEndTime || testDetails.testEndTime,
      course: testDetails.courseId
        ? {
            id: testDetails.courseId,
            title: testDetails.courseTitle,
          }
        : null,
    },
    submission: submissionResponse,
    answers: enrichedAnswers,
  };
};

/**
 * Grade submission - Manual grading for answers (Admin/Teacher only)
 */
export const gradeSubmission = async (
  userId: string,
  testId: string,
  submissionId: string,
  organizationId: string,
  answersToGrade: Array<{ answerId: string; score: number; feedback?: string }>,
) => {
  // Check user permissions
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId,
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;
  const canGrade = canViewAllSubmissions(userRole);

  if (!canGrade) {
    throw new Error(
      "ACCESS_DENIED: Only admins and teachers can grade submissions.",
    );
  }

  // Verify test belongs to organization
  const organizationTest = await testsRepository.findOrganizationTest(
    testId,
    organizationId,
  );
  if (!organizationTest) {
    throw new Error("Test not found or access denied");
  }

  // Verify submission belongs to test and organization
  const submission = await testsRepository.findSubmissionById(
    submissionId,
    testId,
    organizationId,
  );
  if (!submission) {
    throw new Error("Submission not found");
  }

  // Get all questions for the test to validate marks
  const testQuestions = await testsRepository.findDetailedTestQuestions(testId);
  const questionsMap = new Map(testQuestions.map((q) => [q.id, q]));

  // OPTIMIZED: Batch fetch all answers in ONE query instead of N queries
  const answerIds = answersToGrade.map((a) => a.answerId);
  const answersToUpdate = await testsRepository.findAnswersByIds(answerIds);

  // Create answer lookup map for fast access
  const answersMap = new Map(answersToUpdate.map((a) => [a.id, a]));

  // Validate all answers before updating
  const gradingUpdates = [];
  const skippedAnswers = [];

  for (const gradeData of answersToGrade) {
    const answer = answersMap.get(gradeData.answerId);

    // Verify answer exists
    if (!answer) {
      throw new Error(`Answer ${gradeData.answerId} not found`);
    }

    // Verify answer belongs to this submission
    if (answer.submissionId !== submissionId) {
      throw new Error(
        `Answer ${gradeData.answerId} does not belong to this submission`,
      );
    }

    // Check if answer is locked (auto-graded answers should not be manually updated)
    if (answer.locked) {
      skippedAnswers.push({
        answerId: gradeData.answerId,
        reason: "Answer is locked (auto-graded) and cannot be manually graded",
      });
      continue; // Skip this answer
    }

    // Get question details to validate score
    const question = questionsMap.get(answer.questionId);
    if (!question) {
      throw new Error(`Question for answer ${gradeData.answerId} not found`);
    }

    // Validate score does not exceed question marks
    const maxMarks = question.marks || 0;
    if (gradeData.score > maxMarks) {
      throw new Error(
        `Score ${gradeData.score} exceeds maximum marks ${maxMarks} for answer ${gradeData.answerId}`,
      );
    }

    // Prepare update data
    gradingUpdates.push({
      answerId: gradeData.answerId,
      score: gradeData.score,
      marksAwarded: gradeData.score,
      locked: true, // Lock answer after manual grading
      feedback: gradeData.feedback,
      gradedById: userId,
      gradedAt: new Date(),
      isGraded: true,
    });
  }

  // OPTIMIZED: Batch update all answers in parallel
  const gradedAnswers =
    await testsRepository.batchUpdateAnswerGrading(gradingUpdates);

  // Recalculate submission total score
  // Get all answers for this submission to calculate total
  const allAnswers = await testsRepository.findSubmissionAnswers(submissionId);
  const submissionTotalScore = allAnswers.reduce(
    (sum, ans) => sum + (ans.score || 0),
    0,
  );

  // Check if ALL answers are now graded
  const allAnswersGraded = allAnswers.every((ans) => ans.isGraded);

  // Update submission with new total score and grading status
  const updatedSubmission = await testsRepository.updateSubmission(
    submissionId,
    {
      score: submissionTotalScore,
      status: allAnswersGraded ? "GRADED" : submission.status, // Only mark as GRADED if all answers are graded
      gradedAt: allAnswersGraded ? new Date() : submission.gradedAt,
      gradedById: allAnswersGraded ? userId : submission.gradedById,
    },
  );

  return {
    submission: updatedSubmission,
    gradedAnswers,
    totalAnswersGraded: gradedAnswers.length,
    skippedAnswers,
    allAnswersGraded,
    message: `Successfully graded ${gradedAnswers.length} answer(s)${skippedAnswers.length > 0 ? ` (${skippedAnswers.length} locked answer(s) skipped)` : ""}${allAnswersGraded ? ". All answers graded - submission marked as GRADED." : ""}`,
  };
};

export const testsService = {
  getUserOrganizationRole,
  getOrganizationTests,
  getTestById,
  startTest,
  saveAnswer,
  submitTest,
  updateTest,
  patchTest,
  deleteTest,
  releaseTestResults,
  createTest,
  getTestResults,
  getTestSubmissions,
  getSubmissionDetail,
  gradeSubmission,
};
