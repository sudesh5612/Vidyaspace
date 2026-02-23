import { Request, Response } from "express";
import { testsService } from "./tests.service";
import { submissionStatusEnum } from "../db/schema/enums";

import {
  sendSuccess,
  sendCreated,
  sendNotFound,
  sendBadRequest,
  sendInternalError,
} from "../utils/apiResponse";
import logger from "../config/logger";

/**
 * Get all tests for user's active organization
 */
export const getTests = async (req: Request, res: Response): Promise<void> => {
  try {
    // User and active organization are already synced by middleware
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user) {
      sendBadRequest(res, "User not found in database", "USER_NOT_FOUND");
      return;
    }

    if (!activeOrganization) {
      sendBadRequest(
        res,
        "No active organization. Please select an organization to view tests.",
        "NO_ACTIVE_ORGANIZATION",
      );
      return;
    }

    // Extract query parameters for filtering
    const statusParam = req.query.status as string | undefined;
    const validStatuses = [
      ...submissionStatusEnum.enumValues,
      "PENDING",
      "ALL",
    ] as const;

    // ✅ Pagination logic — PUT IT HERE
    const ALLOWED_LIMITS = [15, 25, 50];
    const DEFAULT_LIMIT = 25;

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = ALLOWED_LIMITS.includes(Number(req.query.limit))
      ? Number(req.query.limit)
      : DEFAULT_LIMIT;

    const filters = {
      status:
        statusParam && validStatuses.includes(statusParam as any)
          ? (statusParam as
              | (typeof submissionStatusEnum.enumValues)[number]
              | "PENDING"
              | "ALL")
          : undefined,
      courseId: req.query.courseId as string | undefined,
      isLive:
        req.query.isLive === "true"
          ? true
          : req.query.isLive === "false"
            ? false
            : undefined,
      search: req.query.search as string | undefined,
      testType: req.query.testType as string | undefined,
      categories: req.query.categories 
        ? (req.query.categories as string).split(',').map(c => c.trim())
        : undefined,
    };

    const result = await testsService.getOrganizationTests(
      user.id,
      activeOrganization.id,
      filters,
      { page, limit },
    );

    sendSuccess(
      res,
      {
        tests: result.data,
        meta: result.meta,
        activeOrganization: {
          id: activeOrganization.id,
          name: activeOrganization.name,
          slug: activeOrganization.slug,
        },
        userRole: result.userRole,
        canViewAll: result.canViewAll,
        filters: filters, // Return applied filters
      },
      "Tests retrieved successfully",
    );
  } catch (error) {
    logger.error("Error fetching tests", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      userId: req.user?.id,
      organizationId: (req as any).activeOrganization?.id,
      filters: req.query,
    });
    sendInternalError(res, "Failed to fetch tests", "FETCH_TESTS_ERROR");
  }
};

/**
 * Get test by ID
 */
export const getTestById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user) {
      sendBadRequest(res, "User not found in database", "USER_NOT_FOUND");
      return;
    }

    if (!activeOrganization) {
      sendBadRequest(res, "No active organization", "NO_ACTIVE_ORGANIZATION");
      return;
    }

    const test = await testsService.getTestById(
      user.id,
      id,
      activeOrganization.id,
    );

    if (!test) {
      sendNotFound(res, "Test not found or access denied", "TEST_NOT_FOUND");
      return;
    }

    sendSuccess(
      res,
      {
        test,
        organization: {
          id: activeOrganization.id,
          name: activeOrganization.name,
          slug: activeOrganization.slug,
        },
      },
      "Test retrieved successfully",
    );
  } catch (error) {
    logger.error("Error fetching test by ID", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });
    sendInternalError(res, "Failed to fetch test", "FETCH_TEST_ERROR");
  }
};

/**
 * Create a new test
 */
export const createTest = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user) {
      sendBadRequest(res, "User not found in database", "USER_NOT_FOUND");
      return;
    }

    if (!activeOrganization) {
      sendBadRequest(
        res,
        "No active organization. Please select an organization to create tests.",
        "NO_ACTIVE_ORGANIZATION",
      );
      return;
    }

    const {
      title,
      description,
      instructions,
      duration,
      totalMarks,
      passingMarks,
      isLive,
      scheduledAt,
      endTime,
      courseId,
      questions,
      settings,
      thumbnail,
      isPublished,
      tags,
      testType,
      categories,
      testContent,
    } = req.body;

    // Validate required fields
    if (
      !title ||
      !duration ||
      totalMarks === undefined ||
      passingMarks === undefined
    ) {
      sendBadRequest(
        res,
        "Missing required fields: title, duration, totalMarks, passingMarks",
        "MISSING_FIELDS",
      );
      return;
    }

    // Optional: Validate testType and categories are strings if provided
    if (testType && typeof testType !== 'string') {
      sendBadRequest(res, "testType must be a string", "INVALID_TEST_TYPE");
      return;
    }

    if (categories && (!Array.isArray(categories) || !categories.every((c: any) => typeof c === 'string'))) {
      sendBadRequest(res, "categories must be an array of strings", "INVALID_CATEGORIES");
      return;
    }

    const result = await testsService.createTest(
      user.id,
      activeOrganization.id,
      {
        title,
        description,
        instructions,
        testContent,
        duration: Number(duration),
        totalMarks: Number(totalMarks),
        passingMarks: Number(passingMarks),
        isLive,
        scheduledAt,
        endTime,
        courseId,
        questions,
        settings,
        thumbnail,
        isPublished,
        tags,
        testType,
        categories,
      }
    );

    logger.info("[Tests] Test created successfully", {
      testId: result.test.id,
      title: result.test.title,
      questionCount: result.questions.length,
      organizationId: activeOrganization.id,
      userId: user.id,
    });

    sendCreated(
      res,
      {
        test: result.test,
        questions: result.questions,
        questionCount: result.questions.length,
      },
      "Test created successfully",
    );
  } catch (error) {
    logger.error("Error creating test", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });

    if (error instanceof Error) {
      if (error.message.includes("Access denied")) {
        sendBadRequest(res, error.message, "ACCESS_DENIED");
        return;
      }
      if (error.message.includes("Passing marks")) {
        sendBadRequest(res, error.message, "VALIDATION_ERROR");
        return;
      }
    }

    sendInternalError(res, "Failed to create test", "CREATE_TEST_ERROR");
  }
};

/**
 * Update test
 */
export const updateTest = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const testData = req.body;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const result = await testsService.updateTest(
      user.id,
      id,
      activeOrganization.id,
      testData,
    );

    logger.info("[Tests] Test updated successfully", {
      testId: id,
      title: result.test.title,
      questionCount: result.questionCount,
      questionsUpdated: testData.questions ? true : false,
      organizationId: activeOrganization.id,
      userId: user.id,
    });

    sendSuccess(
      res,
      {
        test: result.test,
        questions: result.questions,
        questionCount: result.questionCount,
      },
      "Test updated successfully",
    );
  } catch (error) {
    logger.error("Error updating test", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    if (error instanceof Error && error.message.includes("Access denied")) {
      sendBadRequest(res, error.message, "ACCESS_DENIED");
      return;
    }

    sendInternalError(res, "Failed to update test", "UPDATE_TEST_ERROR");
  }
};

/**
 * Patch test - generic partial update (Admin/Teacher only)
 * Handles partial updates to test properties like endTime, settings, etc.
 */
export const patchTest = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const patchData = req.body;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const updatedTest = await testsService.patchTest(
      user.id,
      id,
      activeOrganization.id,
      patchData,
    );

    logger.info("[Tests] Test patched successfully", {
      testId: id,
      updatedFields: Object.keys(patchData),
      organizationId: activeOrganization.id,
      userId: user.id,
    });

    sendSuccess(res, { test: updatedTest }, "Test updated successfully");
  } catch (error) {
    logger.error("Error patching test", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    if (error instanceof Error && error.message.includes("Access denied")) {
      sendBadRequest(res, error.message, "ACCESS_DENIED");
      return;
    }

    if (error instanceof Error && error.message.includes("not found")) {
      sendNotFound(res, error.message, "TEST_NOT_FOUND");
      return;
    }

    sendInternalError(res, "Failed to update test", "PATCH_TEST_ERROR");
  }
};

/**
 * Delete test
 */
export const deleteTest = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    await testsService.deleteTest(user.id, id, activeOrganization.id);

    sendSuccess(res, { testId: id }, "Test deleted successfully");
  } catch (error) {
    logger.error("Error deleting test", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    if (error instanceof Error && error.message.includes("Access denied")) {
      sendBadRequest(res, error.message, "ACCESS_DENIED");
      return;
    }

    sendInternalError(res, "Failed to delete test", "DELETE_TEST_ERROR");
  }
};

/**
 * Release test results (Admin/Teacher only)
 */
export const releaseTestResults = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const result = await testsService.releaseTestResults(
      user.id,
      testId,
      activeOrganization.id,
    );

    logger.info("[Tests] Test results released", {
      testId,
      testTitle: result.test.title,
      releasedBy: user.id,
      organizationId: activeOrganization.id,
    });

    sendSuccess(
      res,
      {
        test: {
          id: result.test.id,
          title: result.test.title,
          resultsReleased: result.test.resultsReleased,
        },
      },
      result.message,
    );
  } catch (error) {
    logger.error("Error releasing test results", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
      userId: req.user?.id,
    });

    if (error instanceof Error) {
      if (error.message.includes("Access denied")) {
        sendBadRequest(res, error.message, "ACCESS_DENIED");
        return;
      }
      if (error.message.includes("already been released")) {
        sendBadRequest(res, error.message, "ALREADY_RELEASED");
        return;
      }
      if (error.message.includes("not found")) {
        sendNotFound(res, error.message, "TEST_NOT_FOUND");
        return;
      }
    }

    sendInternalError(
      res,
      "Failed to release test results",
      "RELEASE_RESULTS_ERROR",
    );
  }
};

/**
 * Start a test (create submission)
 */
export const startTest = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const result = await testsService.startTest(
      user.id,
      testId,
      activeOrganization.id,
    );

    sendSuccess(
      res,
      {
        test: result.test,
        submission: result.submission,
      },
      "Test started successfully",
    );
  } catch (error) {
    logger.error("Error starting test", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    if (error instanceof Error) {
      if (
        error.message.includes("not started yet") ||
        error.message.includes("has ended") ||
        error.message.includes("already completed")
      ) {
        sendBadRequest(res, error.message, "TEST_UNAVAILABLE");
        return;
      }
      if (error.message.includes("not found")) {
        sendNotFound(res, error.message, "TEST_NOT_FOUND");
        return;
      }
    }

    sendInternalError(res, "Failed to start test", "START_TEST_ERROR");
  }
};

/**
 * Save answer during test (auto-save)
 * UPDATED: Supports submissionId for multiple attempts
 */
export const saveAnswer = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const { questionId, answer, submissionId } = req.body;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!questionId || answer === undefined) {
      sendBadRequest(
        res,
        "Question ID and answer are required",
        "MISSING_FIELDS",
      );
      return;
    }

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const savedAnswer = await testsService.saveAnswer(
      user.id,
      testId,
      activeOrganization.id,
      questionId,
      answer,
      submissionId,
    );

    sendSuccess(
      res,
      {
        answer: {
          id: savedAnswer.id,
          questionId: savedAnswer.questionId,
          answer: savedAnswer.answer,
          updatedAt: savedAnswer.updatedAt,
        },
      },
      "Answer saved successfully",
    );
  } catch (error) {
    logger.error("Error saving answer", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    if (error instanceof Error) {
      if (error.message.includes("No active test submission")) {
        sendNotFound(res, error.message, "SUBMISSION_NOT_FOUND");
        return;
      }
      if (error.message.includes("Cannot modify")) {
        sendBadRequest(res, error.message, "TEST_ALREADY_SUBMITTED");
        return;
      }
    }

    sendInternalError(res, "Failed to save answer", "SAVE_ANSWER_ERROR");
  }
};

/**
 * Submit final test answers
 * UPDATED: Supports submissionId for multiple attempts
 */
export const submitTest = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const { answers: submittedAnswers, submissionId } = req.body;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!submittedAnswers || !Array.isArray(submittedAnswers)) {
      sendBadRequest(res, "Answers array is required", "MISSING_ANSWERS");
      return;
    }

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const result = await testsService.submitTest(
      user.id,
      testId,
      activeOrganization.id,
      submittedAnswers,
      submissionId,
    );

    sendSuccess(
      res,
      {
        submission: {
          id: result.submission.id,
          status: result.submission.status,
          score: result.submission.score,
          totalMarks: result.submission.totalMarks,
          submittedAt: result.submission.submittedAt,
          gradedAt: result.submission.gradedAt,
        },
        gradedAnswers: result.gradedAnswers,
        allAutoGraded: result.allAutoGraded,
        autoGradedCount: result.autoGradedCount,
        manualGradingRequired: result.manualGradingRequired,
      },
      "Test submitted successfully",
    );
  } catch (error) {
    logger.error("Error submitting test", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    if (error instanceof Error) {
      if (error.message.includes("already been submitted")) {
        sendBadRequest(res, error.message, "TEST_ALREADY_SUBMITTED");
        return;
      }
      if (error.message.includes("not found")) {
        sendNotFound(res, error.message, "SUBMISSION_NOT_FOUND");
        return;
      }
    }

    sendInternalError(res, "Failed to submit test", "SUBMIT_TEST_ERROR");
  }
};

/**
 * Get logged-in student's submission for a test
 * Uses getSubmissionDetail with 'latest' to get user's most recent submission
 */
export const getMySubmission = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user) {
      sendBadRequest(res, "User not found", "USER_NOT_FOUND");
      return;
    }

    if (!activeOrganization) {
      sendBadRequest(res, "No active organization", "NO_ACTIVE_ORGANIZATION");
      return;
    }

    // Use getSubmissionDetail with 'latest' to get user's most recent submission
    const result = await testsService.getSubmissionDetail(
      user.id,
      testId,
      'latest',
      activeOrganization.id
    );

    sendSuccess(res, { 
      test: result.test,
      submission: result.submission,
      answers: result.answers
    }, "Submission retrieved successfully");
  } catch (error: any) {
    if (error.message === "SUBMISSION_NOT_FOUND") {
      sendNotFound(
        res,
        "No submission found for this test",
        "SUBMISSION_NOT_FOUND",
      );
      return;
    }

    logger.error("Error fetching my submission", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
    });

    sendInternalError(
      res,
      "Failed to fetch submission",
      "FETCH_MY_SUBMISSION_ERROR",
    );
  }
};

/**
 * Get test submissions
 * - Admin/Teacher: all submissions
 * - Student: only their own submission
 */
export const getTestSubmissions = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "Invalid request", "INVALID_REQUEST");
      return;
    }

    // Get submissions based on role (service handles authorization)
    const result = await testsService.getTestSubmissions(
      user.id,
      testId,
      activeOrganization.id,
    );

    sendSuccess(
      res,
      {
        test: result.test,
        submissions: result.submissions,
      },
      "Test submissions retrieved successfully",
    );
  } catch (error) {
    logger.error("Error fetching test submissions", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
      userId: req.user?.id,
    });

    sendInternalError(
      res,
      "Failed to fetch test submissions",
      "FETCH_SUBMISSIONS_ERROR",
    );
  }
};

export const getSubmissionDetail = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const testId = req.params.id;
    const submissionId = req.params.submissionId;

    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const result = await testsService.getSubmissionDetail(
      user.id,
      testId,
      submissionId,
      activeOrganization.id,
    );

    if (!result) {
      sendNotFound(res, "Submission not found", "SUBMISSION_NOT_FOUND");
      return;
    }

    // Include test details along with submission and answers
    sendSuccess(
      res,
      {
        test: result.test,
        submission: result.submission,
        answers: result.answers,
      },
      "Submission detail fetched successfully",
    );
  } catch (error: any) {
    if (error.message === "ACCESS_DENIED") {
      sendBadRequest(
        res,
        "You do not have permission to view this submission",
        "ACCESS_DENIED",
      );
      return;
    }

    sendInternalError(
      res,
      "Failed to fetch submission detail",
      "FETCH_SUBMISSION_DETAIL",
    );
  }
};

/**
 * Get test results leaderboard (Admin/Teacher only)
 * Returns ranked list of students with scores and performance statistics
 */
export const getTestResults = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const results = await testsService.getTestResults(
      user.id,
      testId,
      activeOrganization.id,
    );

    sendSuccess(res, results, "Test results retrieved successfully");
  } catch (error) {
    logger.error("Error fetching test results", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
      userId: req.user?.id,
      organizationId: (req as any).activeOrganization?.id,
    });

    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();

      if (
        errorMessage.includes("access denied") ||
        errorMessage.includes("access_denied")
      ) {
        sendBadRequest(
          res,
          "Only admins and teachers can view test results",
          "ACCESS_DENIED",
        );
        return;
      }

      if (errorMessage.includes("not found")) {
        sendNotFound(res, error.message, "TEST_NOT_FOUND");
        return;
      }
    }

    sendInternalError(
      res,
      "Failed to fetch test results",
      "FETCH_RESULTS_ERROR",
    );
  }
};

/**
 * Grade submission - Manual grading for short/long answer questions (Admin/Teacher only)
 */
export const gradeSubmission = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id: testId, submissionId } = req.params;
    const user = req.user;
    const activeOrganization = (req as any).activeOrganization;

    if (!user || !activeOrganization) {
      sendBadRequest(res, "User or organization not found", "INVALID_REQUEST");
      return;
    }

    const { answers } = req.body;

    // Validate request body
    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      sendBadRequest(
        res,
        "Invalid request body. 'answers' array is required.",
        "INVALID_REQUEST_BODY",
      );
      return;
    }

    // Validate each answer has required fields
    for (const answer of answers) {
      if (!answer.answerId || typeof answer.score !== "number") {
        sendBadRequest(
          res,
          "Each answer must have 'answerId' and 'score' fields.",
          "INVALID_ANSWER_FORMAT",
        );
        return;
      }
    }

    const result = await testsService.gradeSubmission(
      user.id,
      testId,
      submissionId,
      activeOrganization.id,
      answers,
    );

    sendSuccess(res, result, "Submission graded successfully");
  } catch (error) {
    logger.error("Error grading submission", {
      error: error instanceof Error ? error.message : "Unknown error",
      testId: req.params.id,
      submissionId: req.params.submissionId,
    });

    if (error instanceof Error) {
      if (error.message.includes("ACCESS_DENIED")) {
        sendBadRequest(res, error.message, "ACCESS_DENIED");
        return;
      }
      if (error.message.includes("not found")) {
        sendNotFound(res, error.message, "NOT_FOUND");
        return;
      }
    }

    sendInternalError(res, "Failed to grade submission", "GRADING_ERROR");
  }
};
