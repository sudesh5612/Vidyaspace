import db from '../config/database';
import {
  users,
  userOrganizations,
  organizations,
  organizationCourses,
  courses,
  enrollments,
  testSubmissions,
  tests,
  videoProgress,
  videos,
} from '../db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';

/**
 * Dashboard Repository
 * Handles all database operations for dashboard
 */

/**
 * Get user's role in organization
 */
export const findUserOrgMembership = async (userId: string, organizationId: string) => {
  const result = await db
    .select()
    .from(userOrganizations)
    .where(
      and(
        eq(userOrganizations.userId, userId),
        eq(userOrganizations.organizationId, organizationId)
      )
    )
    .limit(1);
  
  return result[0] || null;
};

/**
 * Get organization courses
 */
export const findOrgCourses = async (organizationId: string, limit: number = 10) => {
  return await db
    .select({
      id: organizationCourses.id,
      courseId: organizationCourses.courseId,
      organizationId: organizationCourses.organizationId,
      isActive: organizationCourses.isActive,
      course: {
        id: courses.id,
        title: courses.title,
        description: courses.description,
        thumbnail: courses.thumbnail,
      },
    })
    .from(organizationCourses)
    .innerJoin(courses, eq(organizationCourses.courseId, courses.id))
    .where(
      and(
        eq(organizationCourses.organizationId, organizationId),
        eq(organizationCourses.isActive, true)
      )
    )
    .limit(limit);
};

/**
 * Get user enrollments
 */
export const findUserEnrollments = async (userId: string, organizationId: string, limit: number = 5) => {
  return await db
    .select({
      id: enrollments.id,
      progress: enrollments.progress,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
      course: {
        id: courses.id,
        title: courses.title,
        description: courses.description,
      },
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.organizationId, organizationId)
      )
    )
    .orderBy(desc(enrollments.enrolledAt))
    .limit(limit);
};

/**
 * Get user test submissions
 */
export const findUserTestSubmissions = async (userId: string, organizationId: string, limit: number = 5) => {
  return await db
    .select({
      id: testSubmissions.id,
      status: testSubmissions.status,
      score: testSubmissions.score,
      startedAt: testSubmissions.startedAt,
      submittedAt: testSubmissions.submittedAt,
      test: {
        id: tests.id,
        title: tests.title,
        totalMarks: tests.totalMarks,
        resultsReleased: tests.resultsReleased,
      },
    })
    .from(testSubmissions)
    .innerJoin(tests, eq(testSubmissions.testId, tests.id))
    .where(
      and(
        eq(testSubmissions.userId, userId),
        eq(testSubmissions.organizationId, organizationId)
      )
    )
    .orderBy(desc(testSubmissions.submittedAt))
    .limit(limit);
};

/**
 * Get user video progress
 */
export const findUserVideoProgress = async (userId: string, organizationId: string, limit: number = 5) => {
  return await db
    .select({
      id: videoProgress.id,
      progress: videoProgress.progress,
      completed: videoProgress.completed,
      lastWatchedAt: videoProgress.lastWatchedAt,
      video: {
        id: videos.id,
        title: videos.title,
        duration: videos.duration,
      },
    })
    .from(videoProgress)
    .innerJoin(videos, eq(videoProgress.videoId, videos.id))
    .where(
      and(
        eq(videoProgress.userId, userId),
        eq(videoProgress.organizationId, organizationId)
      )
    )
    .orderBy(desc(videoProgress.lastWatchedAt))
    .limit(limit);
};

export const dashboardRepository = {
  findUserOrgMembership,
  findOrgCourses,
  findUserEnrollments,
  findUserTestSubmissions,
  findUserVideoProgress,
};