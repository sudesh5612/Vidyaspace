/**
 * Drizzle ORM Schema - Enums
 * All enum types used across the database
 */
import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
  'SUPER_ADMIN',
  'ORG_ADMIN',
  'TEACHER',
  'STUDENT',
]);

export const organizationRoleEnum = pgEnum('organization_role', [
  'ADMIN',
  'TEACHER',
  'STUDENT',
]);

export const invitationStatusEnum = pgEnum('invitation_status', [
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'EXPIRED',
]);

export const enrollmentStatusEnum = pgEnum('enrollment_status', [
  'ACTIVE',
  'COMPLETED',
  'SUSPENDED',
]);

export const videoStatusEnum = pgEnum('video_status', [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
]);

export const submissionStatusEnum = pgEnum('submission_status', [
  'NOT_STARTED',
  'IN_PROGRESS',
  'SUBMITTED',
  'GRADED',
  'LATE_SUBMISSION',
]);

export const questionTypeEnum = pgEnum('question_type', [
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'SHORT_ANSWER',
  'ESSAY',
]);

export const proctoringStatusEnum = pgEnum('proctoring_status', [
  'ACTIVE',
  'PAUSED',
  'ENDED',
  'DISCONNECTED',
]);

export const recordingStatusEnum = pgEnum('recording_status', [
  'RECORDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
]);

export const analyticsTypeEnum = pgEnum('analytics_type', [
  'USER_ACTIVITY',
  'TEST_PERFORMANCE',
  'VIDEO_ENGAGEMENT',
  'COURSE_COMPLETION',
  'ORGANIZATION_OVERVIEW',
]);

export const testTypeEnum = pgEnum('test_type', [
  'FULL_LENGTH',
  'SECTION_WISE',
  'FULL_LENGTH_COMPREHENSIVE',
  'SECTION_WISE_COMPREHENSIVE',
]);

export const testCategoryEnum = pgEnum('test_category', [
  'JEE',
  'JEE_MAIN',
  'JEE_ADVANCED',
  'NEET',
  'NEET_UG',
  'NEET_PG',
  'STATE_BOARD',
  'CBSE',
  'ICSE',
  'RRB',
  'RRB_NTPC',
  'RRB_JE',
  'IBPS',
  'IBPS_PO',
  'IBPS_CLERK',
  'IBPS_RRB',
  'SSC',
  'SSC_CGL',
  'SSC_CHSL',
  'UPSC',
  'GATE',
  'CAT',
  'CLAT',
  'OTHER',
]);

export const invitationEmailStatusEnum = pgEnum(
  "invitation_email_status",
  ["CREATED", "QUEUED", "SENT", "DELIVERED", "FAILED", "BOUNCED"]
);