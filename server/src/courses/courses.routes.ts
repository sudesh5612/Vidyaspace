/**
 * Courses Routes
 * Handles course-related endpoints
 */
import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { syncUserWithOrg } from "../middleware/userSync";
import { coursesController } from "./courses.controller";

const router = Router();

// Apply authentication and user-sync middleware (same style as dashboard.route.ts)
router.use(requireAuth());
router.use(syncUserWithOrg);

/**
 * courses
 */
router.get("/", coursesController.getCourses);
router.get("/:courseId", coursesController.getCourseById);
router.post("/", coursesController.createCourse);
router.put("/:courseId", coursesController.updateCourse);
router.delete("/:courseId", coursesController.deleteCourse);
router.patch("/:courseId/publish", coursesController.publishCourse);

/**
 * Chapters
 */
router.get("/:courseId/chapters", coursesController.getChapters);
router.post("/:courseId/chapters", coursesController.createChapter);
router.put("/:courseId/chapters/:chapterId", coursesController.updateChapter);
router.delete("/:courseId/chapters/:chapterId", coursesController.deleteChapter);
router.patch("/:courseId/chapters/:chapterId/publish", coursesController.publishChapter);

export default router;
