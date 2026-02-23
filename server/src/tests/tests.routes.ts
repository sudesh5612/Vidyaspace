import { Router } from "express";
import * as testsController from "./tests.controller";
import * as testConfigController from "./testConfig.controller";
import { requireAuth } from "@clerk/express";
import { syncUserWithOrg } from "../middleware/userSync";

const router = Router();

// Apply authentication to all test routes
router.use(requireAuth());

// Sync user with database and active organization after authentication
router.use(syncUserWithOrg);

/**
 * Tests Routes
 * Feature-based structure: Routes → Controller → Service → Repository
 *
 * Route Order: More specific routes MUST come before general :id routes
 */

// Get test configuration (types and categories) - public config endpoint
router.get("/config/types", testConfigController.getTestTypes);
router.get("/config/categories", testConfigController.getTestCategories);
router.get("/config", testConfigController.getTestConfig);

// Get all tests for user's organization
router.get("/", testsController.getTests);

// Create new test
router.post("/", testsController.createTest);

// Start a test (create submission) - specific route before /:id
router.post("/:id/start", testsController.startTest);

// Save answer during test (auto-save) - specific route before /:id
router.patch("/:id/submit", testsController.saveAnswer);

// Submit final test answers - specific route before /:id
router.post("/:id/submit", testsController.submitTest);

// Student: get my submission (resume / review)\nrouter.get("/:id/my-submission", testsController.getMySubmission);

// Admin submission
router.get("/:id/submissions", testsController.getTestSubmissions);
router.get("/:id/submissions/:submissionId",testsController.getSubmissionDetail);

/**
 * Grade submission (Admin/Teacher only)
 * POST /tests/:id/submissions/:submissionId/grade
 * 
 * Request Body:
 * {
 *   "answers": [
 *     {
 *       "answerId": "uuid-string",
 *       "score": number,
 *       "feedback": "optional feedback text"
 *     }
 *   ]
 * }
 * 
 * - Validates user has permission to grade (Admin/Teacher only)
 * - Validates score does not exceed question's max marks
 * - Updates answer with score, marksAwarded, feedback, gradedById, gradedAt, isGraded
 * - Recalculates submission's total score
 */
router.post("/:id/submissions/:submissionId/grade", testsController.gradeSubmission);

// Release test results (Admin/Teacher only) - specific route before /:id
router.patch("/:id/release-results", testsController.releaseTestResults);

// Get test results leaderboard (Admin/Teacher only) - specific route before /:id
router.get("/:id/results", testsController.getTestResults);

// Get test by ID - general route comes after specific ones
router.get("/:id", testsController.getTestById);

// Patch test - general route for partial updates (Admin/Teacher only)
router.patch("/:id", testsController.patchTest);

// Update test - general route
router.put("/:id", testsController.updateTest);

// Delete test - general route
router.delete("/:id", testsController.deleteTest);

export default router;
