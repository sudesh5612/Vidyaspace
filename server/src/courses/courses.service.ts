import { coursesRepository } from "./courses.repository";
import logger from "../config/logger";
import { canManageCourses } from "../utils/permissions";

/**
 * Courses Service
 * Contains business logic for course operations
 */

interface CourseListResponse {
  user: {
    id: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    role: string | null;
  };
  activeOrganization: {
    id: string;
    name: string;
    slug: string;
  } | null;
  courses: any[];
  canManage: boolean;
}

interface CourseDetailResponse {
  course: any;
  lessons: any[];
  tests: any[];
  canManage: boolean;
}

export const getCourses = async (user: any, activeOrganization: any): Promise<CourseListResponse> => {
  logger.info("Fetching courses list", {
    userId: user?.id,
    organizationId: activeOrganization?.id,
  });

  if (!activeOrganization) {
    return {
      user: {
        id: user.id,
        email: user.email || null,
        firstName: user.firstName || null,
        lastName: user.lastName || null,
        role: user.role || null,
      },
      activeOrganization: null,
      courses: [],
      canManage: false,
    };
  }

  // Get user's role in the organization
  const membership = await coursesRepository.findUserOrgMembership(user.id, activeOrganization.id);
  const userRole = membership?.role || 'STUDENT';
  const canManage = canManageCourses(userRole);

  const courses = await coursesRepository.findOrgCourses(activeOrganization.id);

  logger.info("Courses fetched successfully", {
    userId: user.id,
    organizationId: activeOrganization.id,
    fetched: Array.isArray(courses) ? courses.length : 0,
    userRole,
    canManage,
  });

  return {
    user: {
      id: user.id,
      email: user.email || null,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      role: user.role || null,
    },
    activeOrganization: {
      id: activeOrganization.id,
      name: activeOrganization.name,
      slug: activeOrganization.slug,
    },
    courses,
    canManage,
  };
};

export const getCourseById = async (courseId: string, user: any, activeOrganization: any): Promise<CourseDetailResponse | null> => {
  logger.info("Fetching course details", { courseId, userId: user?.id });

  const course = await coursesRepository.findCourseById(courseId, activeOrganization?.id);

  if (!course) {
    logger.warn("Course not found", { courseId });
    return null;
  }

  // Get user's role in the organization
  const membership = await coursesRepository.findUserOrgMembership(user.id, activeOrganization?.id);
  const userRole = membership?.role || 'STUDENT';
  const canManage = canManageCourses(userRole);

  // lessons/tests are placeholders — implement if you add lessons/tests tables
  const [lessons, tests] = await Promise.all([
    coursesRepository.findCourseLessons(courseId),
    coursesRepository.findCourseTests(courseId),
  ]);

  logger.info("Course details loaded", {
    courseId,
    lessons: lessons.length,
    tests: tests.length,
    canManage,
  });

  return { course, lessons, tests, canManage };
};

export const createCourse = async (data: any, user: any, activeOrganization: any) => {
  logger.info("Creating new course", { createdBy: user?.id, orgId: activeOrganization?.id });

  const newCourse = await coursesRepository.createCourse(data, user.id, activeOrganization.id);

  logger.info("Course created successfully", { courseId: newCourse.id });
  return newCourse;
};

export const updateCourse = async (courseId: string, data: any, user: any, activeOrganization: any) => {
  logger.info("Updating course", { courseId, updatedBy: user?.id });

  const updatedCourse = await coursesRepository.updateCourse(courseId, data, activeOrganization?.id);
  if (!updatedCourse) {
    logger.warn("Course not found for update", { courseId });
    return null;
  }

  logger.info("Course updated successfully", { courseId });
  return updatedCourse;
};

export const deleteCourse = async (courseId: string, user: any, activeOrganization: any) => {
  logger.info("Deleting course", { courseId, deletedBy: user?.id });

  const deleted = await coursesRepository.deleteCourse(courseId, activeOrganization?.id);
  if (!deleted) {
    logger.warn("Course not found for deletion", { courseId });
    return null;
  }

  logger.info("Course deleted successfully", { courseId });
  return deleted;
};

export const publishCourse = async (courseId: string, isPublished: boolean, user: any, activeOrganization: any) => {
  logger.info("Publishing course", { courseId, publishedBy: user?.id, isPublished });

  const publishedCourse = await coursesRepository.publishCourse(courseId, isPublished);
  if (!publishedCourse) {
    logger.warn("Course not found for publishing", { courseId });
    return null;
  }

  logger.info("Course publish status updated", { courseId, isPublished });
  return publishedCourse;
};

/* ---------------- Chapters ---------------- */

export const createChapter = async (courseId: string, data: any, user: any, activeOrganization: any) => {
  logger.info("Creating chapter for course", { courseId, createdBy: user?.id });

  const chapter = await coursesRepository.createChapter(courseId, {
    title: data.title,
    description: data.description,
    isPublished: !!data.isPublished,
  });

  logger.info("Chapter created successfully", { chapterId: chapter.id, courseId });
  return chapter;
};

export const updateChapter = async (chapterId: string, data: any, user: any, activeOrganization: any) => {
  logger.info("Updating chapter", { chapterId, updatedBy: user?.id });

  const updated = await coursesRepository.updateChapter(chapterId, data);
  if (!updated) {
    logger.warn("Chapter not found for update", { chapterId });
    return null;
  }

  logger.info("Chapter updated successfully", { chapterId });
  return updated;
};

export const deleteChapter = async (chapterId: string, user: any, activeOrganization: any) => {
  logger.info("Deleting chapter", { chapterId, deletedBy: user?.id });

  const deleted = await coursesRepository.deleteChapter(chapterId);
  if (!deleted) {
    logger.warn("Chapter not found for deletion", { chapterId });
    return null;
  }

  logger.info("Chapter deleted successfully", { chapterId });
  return deleted;
};

export const publishChapter = async (chapterId: string, isPublished: boolean, user: any, activeOrganization: any) => {
  logger.info("Publishing chapter", { chapterId, publishedBy: user?.id, isPublished });

  const updated = await coursesRepository.publishChapter(chapterId, isPublished);
  if (!updated) {
    logger.warn("Chapter not found for publishing", { chapterId });
    return null;
  }

  logger.info("Chapter publish status updated", { chapterId, isPublished });
  return updated;
};

export const getChapters = async (courseId: string, user: any, activeOrganization: any) => {
  logger.info("Fetching chapters for course", { courseId, userId: user?.id });

  // if user can manage, return all; otherwise only published. Permission check is controller's responsibility.
  const chapters = await coursesRepository.getChapters(courseId, false);

  logger.info("Chapters fetched successfully", { courseId, count: chapters.length });
  return chapters;
};

export const courseService = {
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
