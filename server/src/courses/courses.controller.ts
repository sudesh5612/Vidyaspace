import { Request, Response } from "express";
import { courseService } from "./courses.service";
import { sendSuccess, sendNotFound, sendInternalError } from "../utils/apiResponse";
import logger from "../config/logger";

/**
 * Courses Controller
 * Handles all course-related HTTP requests
 */

// Helper to get user and organization from request
const getUserAndOrg = (req: Request) => {
  // keep your current pattern — you can replace with proper typing later
  // @ts-ignore
  const user = req.user;
  // @ts-ignore
  const activeOrganization = req.activeOrganization;
  return { user, activeOrganization };
};

/* ---------------- Courses ---------------- */

export const getCourses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { user, activeOrganization } = getUserAndOrg(req);
    if (!user) {
      sendNotFound(res, "User not found", "USER_NOT_FOUND");
      return;
    }
    const payload = await courseService.getCourses(user, activeOrganization);
    sendSuccess(res, payload, "Courses retrieved successfully");
  } catch (error) {
    logger.error("Error fetching courses", { error: error instanceof Error ? error.message : error });
    sendInternalError(res, "Failed to fetch courses", "FETCH_COURSES_ERROR");
  }
};

export const getCourseById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);
    const result = await courseService.getCourseById(courseId, user, activeOrganization);

    if (!result) {
      sendNotFound(res, "Course not found", "COURSE_NOT_FOUND");
      return;
    }

    sendSuccess(res, result, "Course details retrieved");
  } catch (error) {
    logger.error("Error fetching course by ID", { error: error instanceof Error ? error.message : error, courseId: (req.params as any).courseId });
    sendInternalError(res, "Failed to fetch course", "FETCH_COURSE_ERROR");
  }
};

export const createCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const { user, activeOrganization } = getUserAndOrg(req);
    if (!user) {
      sendNotFound(res, "User not found", "USER_NOT_FOUND");
      return;
    }
    if (!activeOrganization) {
      sendNotFound(res, "Active organization not found", "ORG_NOT_FOUND");
      return;
    }

    const newCourse = await courseService.createCourse(data, user, activeOrganization);
    sendSuccess(res, newCourse, "Course created successfully");
  } catch (error) {
    logger.error("Error creating course", { error: error instanceof Error ? error.message : error, payload: req.body });
    sendInternalError(res, "Failed to create course", "CREATE_COURSE_ERROR");
  }
};

export const updateCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);
    const updated = await courseService.updateCourse(courseId, req.body, user, activeOrganization);

    if (!updated) {
      sendNotFound(res, "Course not found", "COURSE_NOT_FOUND");
      return;
    }

    sendSuccess(res, updated, "Course updated successfully");
  } catch (error) {
    logger.error("Error updating course", { error: error instanceof Error ? error.message : error, courseId: (req.params as any).courseId });
    sendInternalError(res, "Failed to update course", "UPDATE_COURSE_ERROR");
  }
};

export const deleteCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);
    const deleted = await courseService.deleteCourse(courseId, user, activeOrganization);

    if (!deleted) {
      sendNotFound(res, "Course not found", "COURSE_NOT_FOUND");
      return;
    }

    sendSuccess(res, null, "Course deleted successfully");
  } catch (error) {
    logger.error("Error deleting course", { error: error instanceof Error ? error.message : error, courseId: (req.params as any).courseId });
    sendInternalError(res, "Failed to delete course", "DELETE_COURSE_ERROR");
  }
};

export const publishCourse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId } = req.params as any;
    const { isPublished } = req.body;
    const { user, activeOrganization } = getUserAndOrg(req);

    const published = await courseService.publishCourse(courseId, !!isPublished, user, activeOrganization);

    if (!published) {
      sendNotFound(res, "Course not found", "COURSE_NOT_FOUND");
      return;
    }

    sendSuccess(res, published, "Course publish status updated");
  } catch (error) {
    logger.error("Error publishing course", { error: error instanceof Error ? error.message : error, courseId: (req.params as any).courseId });
    sendInternalError(res, "Failed to publish course", "PUBLISH_COURSE_ERROR");
  }
};

/* ---------------- Chapters ---------------- */

export const createChapter = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);

    if (!user) {
      sendNotFound(res, "User not found", "USER_NOT_FOUND");
      return;
    }
    if (!activeOrganization) {
      sendNotFound(res, "Active organization not found", "ORG_NOT_FOUND");
      return;
    }

    // permission check should be done in middleware or here (omitted for brevity)
    const chapter = await courseService.createChapter(courseId, req.body, user, activeOrganization);
    sendSuccess(res, chapter, "Chapter created successfully");
  } catch (error) {
    logger.error("Error creating chapter", { error: error instanceof Error ? error.message : error, payload: req.body });
    sendInternalError(res, "Failed to create chapter", "CREATE_CHAPTER_ERROR");
  }
};

export const updateChapter = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chapterId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);

    const updated = await courseService.updateChapter(chapterId, req.body, user, activeOrganization);
    if (!updated) {
      sendNotFound(res, "Chapter not found", "CHAPTER_NOT_FOUND");
      return;
    }

    sendSuccess(res, updated, "Chapter updated successfully");
  } catch (error) {
    logger.error("Error updating chapter", { error: error instanceof Error ? error.message : error, payload: req.body });
    sendInternalError(res, "Failed to update chapter", "UPDATE_CHAPTER_ERROR");
  }
};

export const deleteChapter = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chapterId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);

    const deleted = await courseService.deleteChapter(chapterId, user, activeOrganization);
    if (!deleted) {
      sendNotFound(res, "Chapter not found", "CHAPTER_NOT_FOUND");
      return;
    }

    sendSuccess(res, null, "Chapter deleted successfully");
  } catch (error) {
    logger.error("Error deleting chapter", { error: error instanceof Error ? error.message : error });
    sendInternalError(res, "Failed to delete chapter", "DELETE_CHAPTER_ERROR");
  }
};

export const publishChapter = async (req: Request, res: Response): Promise<void> => {
  try {
    const { chapterId } = req.params as any;
    const { isPublished } = req.body;
    const { user, activeOrganization } = getUserAndOrg(req);

    const updated = await courseService.publishChapter(chapterId, !!isPublished, user, activeOrganization);
    if (!updated) {
      sendNotFound(res, "Chapter not found", "CHAPTER_NOT_FOUND");
      return;
    }

    sendSuccess(res, updated, "Chapter publish status updated");
  } catch (error) {
    logger.error("Error publishing chapter", { error: error instanceof Error ? error.message : error });
    sendInternalError(res, "Failed to publish chapter", "PUBLISH_CHAPTER_ERROR");
  }
};

export const getChapters = async (req: Request, res: Response): Promise<void> => {
  try {
    const { courseId } = req.params as any;
    const { user, activeOrganization } = getUserAndOrg(req);

    // decide whether to return only published chapters or all based on user's role
    // for now controller simply requests all; implement role check where you see fit
    const chapters = await courseService.getChapters(courseId, user, activeOrganization);
    sendSuccess(res, chapters, "Chapters retrieved successfully");
  } catch (error) {
    logger.error("Error fetching chapters", { error: error instanceof Error ? error.message : error });
    sendInternalError(res, "Failed to fetch chapters", "FETCH_CHAPTERS_ERROR");
  }
};

/**
 * Export controller object
 */
export const coursesController = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  publishCourse,
  createChapter,
  updateChapter,
  deleteChapter,
  publishChapter,
  getChapters,
};
