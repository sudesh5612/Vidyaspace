import db from "../config/database";
import {
  courses,
  chapters,
  organizationCourses,
  videos,
  userOrganizations,
} from "../db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

/**
 * Courses Repository
 * Handles database operations for courses and chapters
 */

/* ============================================================
 * GET ALL COURSES FOR AN ORGANIZATION (WITH COUNTS)
 * ============================================================ */
export const findOrgCourses = async (organizationId: string) => {
  return await db
    .select({
      id: courses.id,
      title: courses.title,
      description: courses.description,
      thumbnail: courses.thumbnail,
      isPublished: courses.isPublished,
      createdAt: courses.createdAt,

      chapterCount: sql<number>`count(distinct ${chapters.id})`,
      testCount: sql<number>`0`,
      videoCount: sql<number>`count(distinct ${videos.id})`,
      enrollmentCount: sql<number>`0`, // placeholder (no enrollments table yet)
    })
    .from(organizationCourses)
    .innerJoin(courses, eq(organizationCourses.courseId, courses.id))
    .leftJoin(chapters, eq(chapters.courseId, courses.id))
    .leftJoin(videos, eq(videos.chapterId, chapters.id))
    .where(
      and(
        eq(organizationCourses.organizationId, organizationId),
        eq(organizationCourses.isActive, true)
      )
    )
    .groupBy(courses.id);
};

/* ============================================================
 * GET COURSE BY ID (optionally ensure it belongs to org)
 * ============================================================ */
export const findCourseById = async (
  courseId: string,
  organizationId?: string
) => {
  // If organizationId provided, ensure there's a row in organization_courses linking them
  if (organizationId) {
    const result = await db
      .select({
        id: courses.id,
        title: courses.title,
        description: courses.description,
        thumbnail: courses.thumbnail,
        isPublished: courses.isPublished,
        createdAt: courses.createdAt,
        createdById: courses.createdById,
        metadata: courses.metadata,
      })
      .from(organizationCourses)
      .innerJoin(courses, eq(organizationCourses.courseId, courses.id))
      .where(
        and(
          eq(organizationCourses.organizationId, organizationId),
          eq(organizationCourses.courseId, courseId),
          eq(organizationCourses.isActive, true)
        )
      )
      .limit(1);

    return result?.[0] || null;
  }

  const result = await db
    .select({
      id: courses.id,
      title: courses.title,
      description: courses.description,
      thumbnail: courses.thumbnail,
      isPublished: courses.isPublished,
      createdAt: courses.createdAt,
      createdById: courses.createdById,
      metadata: courses.metadata,
    })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1);

  return result?.[0] || null;
};

/* ============================================================
 * GET COURSE LESSONS (placeholder - your schema doesn't have lessons table)
 * Returns empty array for now (implement if you add lessons table)
 * ============================================================ */
export const findCourseLessons = async (courseId: string) => {
  // If you later add a lessons table, replace this with a real query.
  return [];
};

/* ============================================================
 * GET COURSE TESTS (placeholder - implement if you add tests table)
 * ============================================================ */
export const findCourseTests = async (courseId: string) => {
  return [];
};

/* ============================================================
 * CREATE COURSE
 * - inserts into courses
 * - links into organization_courses (requires addedById)
 * ============================================================ */
export const createCourse = async (
  data: any,
  userId: string,
  organizationId: string
) => {
  const [course] = await db
    .insert(courses)
    .values({
      title: data.title,
      description: data.description || null,
      thumbnail: data.thumbnail || null,
      createdById: userId,
      isGlobal: !!data.isGlobal,
      isPublished: !!data.isPublished,
      metadata: data.metadata || null,
    })
    .returning();

  // link to organization_courses (addedById is required in your schema)
  await db.insert(organizationCourses).values({
    organizationId,
    courseId: course.id,
    addedById: userId,
    isActive: true,
  });

  return course;
};

/* ============================================================
 * UPDATE COURSE
 * ============================================================ */
export const updateCourse = async (
  courseId: string,
  data: Partial<any>,
  organizationId?: string
) => {
  // Optionally ensure org ownership before updating (service layer can check)
  const [updated] = await db
    .update(courses)
    .set({
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.thumbnail !== undefined && { thumbnail: data.thumbnail }),
      ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
      ...(data.metadata !== undefined && { metadata: data.metadata }),
      updatedAt: new Date(),
    })
    .where(eq(courses.id, courseId))
    .returning();

  return updated || null;
};

/* ============================================================
 * DELETE COURSE
 * ============================================================ */
export const deleteCourse = async (
  courseId: string,
  organizationId?: string
) => {
  await db.delete(courses).where(eq(courses.id, courseId));
  // you may want to soft-delete or check organization link first
  return true;
};

/* ============================================================
 * PUBLISH/UNPUBLISH COURSE
 * NOTE: your schema doesn't have publishedAt column, so only update isPublished
 * ============================================================ */
export const publishCourse = async (
  courseId: string,
  isPublished: boolean = true
) => {
  const [updated] = await db
    .update(courses)
    .set({
      isPublished,
      updatedAt: new Date(),
    })
    .where(eq(courses.id, courseId))
    .returning();

  return updated || null;
};

/* ============================================================
 * CHAPTERS: create, update, delete, publish, list
 * ============================================================ */

/**
 * createChapter - calculates next position and inserts chapter
 */
export const createChapter = async (
  courseId: string,
  data: { title: string; description?: string; isPublished?: boolean }
) => {
  // compute next position
  const last = await db
    .select({ pos: chapters.position })
    .from(chapters)
    .where(eq(chapters.courseId, courseId))
    .orderBy(desc(chapters.position))
    .limit(1);

  const position = last?.[0] ? last[0].pos + 1 : 1;

  const [chapter] = await db
    .insert(chapters)
    .values({
      title: data.title,
      description: data.description || null,
      position,
      isPublished: !!data.isPublished,
      courseId,
    })
    .returning();

  return chapter;
};

/**
 * updateChapter
 */
export const updateChapter = async (chapterId: string, data: Partial<any>) => {
  const [updated] = await db
    .update(chapters)
    .set({
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.position !== undefined && { position: data.position }),
      ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
      updatedAt: new Date(),
    })
    .where(eq(chapters.id, chapterId))
    .returning();

  return updated || null;
};

/**
 * deleteChapter
 */
export const deleteChapter = async (chapterId: string) => {
  await db.delete(chapters).where(eq(chapters.id, chapterId));
  return true;
};

/**
 * publishChapter (set isPublished true/false)
 */
export const publishChapter = async (
  chapterId: string,
  isPublished: boolean
) => {
  const [updated] = await db
    .update(chapters)
    .set({
      isPublished,
      updatedAt: new Date(),
    })
    .where(eq(chapters.id, chapterId))
    .returning();

  return updated || null;
};

/**
 * getChapters - list chapters for a course ordered by position
 */
export const getChapters = async (courseId: string, onlyPublished = false) => {
  const whereClause = onlyPublished
    ? [eq(chapters.courseId, courseId), eq(chapters.isPublished, true)]
    : [eq(chapters.courseId, courseId)];

  return await db
    .select({
      id: chapters.id,
      title: chapters.title,
      description: chapters.description,
      position: chapters.position,
      isPublished: chapters.isPublished,
      createdAt: chapters.createdAt,
      updatedAt: chapters.updatedAt,
    })
    .from(chapters)
    .where(and(...whereClause))
    .orderBy(chapters.position);
};

/**
 * Get user's organization membership to check role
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
 * Export repository
 */
export const coursesRepository = {
  findOrgCourses,
  findCourseById,
  findCourseLessons,
  findCourseTests,
  createCourse,
  updateCourse,
  deleteCourse,
  publishCourse,
  createChapter,
  updateChapter,
  deleteChapter,
  publishChapter,
  getChapters,
  findUserOrgMembership,
};
