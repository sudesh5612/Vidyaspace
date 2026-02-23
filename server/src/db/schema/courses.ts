/**
 * Drizzle ORM Schema - Courses
 * Course, Chapter, Video, and Enrollment tables
 */
import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  integer,
  jsonb,
  real,
  bigint,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { videoStatusEnum, enrollmentStatusEnum } from "./enums";
import { users } from "./users";
import { organizations } from "./users";

// Courses table
export const courses = pgTable("courses", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  thumbnail: text("thumbnail"),
  createdById: text("created_by_id").notNull(),
  isGlobal: boolean("is_global").default(false).notNull(),
  isPublished: boolean("is_published").default(false).notNull(),
  enableFreeTier: boolean("enable_free_tier").default(false).notNull(), // Free tier access
  hasLiveClasses: boolean("has_live_classes").default(false).notNull(), // Requires Pro subscription
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Organization Courses (junction table)
export const organizationCourses = pgTable(
  "organization_courses",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    addedById: text("added_by_id").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    customSettings: jsonb("custom_settings"),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      orgCourseIdx: uniqueIndex("org_course_idx").on(
        table.organizationId,
        table.courseId
      ),
    };
  }
);

// Chapters table
export const chapters = pgTable(
  "chapters",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    position: integer("position").notNull(),
    isPublished: boolean("is_published").default(false).notNull(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  }
);

// Videos table
export const videos = pgTable("videos", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  originalUrl: text("original_url").notNull(),
  processedUrls: jsonb("processed_urls"),
  duration: integer("duration"),
  size: bigint("size", { mode: "bigint" }),
  status: videoStatusEnum("status").default("PENDING").notNull(),
  chapterId: text("chapter_id")
    .notNull()
    .references(() => chapters.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Video Progress table
export const videoProgress = pgTable(
  "video_progress",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    organizationId: text("organization_id").notNull(),
    progress: real("progress").default(0).notNull(),
    completed: boolean("completed").default(false).notNull(),
    watchTime: integer("watch_time").default(0).notNull(),
    lastWatchedAt: timestamp("last_watched_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => {
    return {
      userVideoOrgIdx: uniqueIndex("user_video_org_idx").on(
        table.userId,
        table.videoId,
        table.organizationId
      ),
    };
  }
);

// Enrollments table
export const enrollments = pgTable(
  "enrollments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    organizationId: text("organization_id").notNull(),
    status: enrollmentStatusEnum("status").default("ACTIVE").notNull(),
    progress: real("progress").default(0).notNull(),
    enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
  },
  (table) => {
    return {
      userCourseOrgIdx: uniqueIndex("user_course_org_idx").on(
        table.userId,
        table.courseId,
        table.organizationId
      ),
    };
  }
);

// Relations
export const coursesRelations = relations(courses, ({ many }) => ({
  chapters: many(chapters),
  enrollments: many(enrollments),
  organizationCourses: many(organizationCourses),
}));

export const organizationCoursesRelations = relations(
  organizationCourses,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [organizationCourses.organizationId],
      references: [organizations.id],
    }),
    course: one(courses, {
      fields: [organizationCourses.courseId],
      references: [courses.id],
    }),
  })
);

export const chaptersRelations = relations(chapters, ({ one, many }) => ({
  course: one(courses, {
    fields: [chapters.courseId],
    references: [courses.id],
  }),
  videos: many(videos),
}));

export const videosRelations = relations(videos, ({ one, many }) => ({
  chapter: one(chapters, {
    fields: [videos.chapterId],
    references: [chapters.id],
  }),
  videoProgress: many(videoProgress),
}));

export const videoProgressRelations = relations(videoProgress, ({ one }) => ({
  user: one(users, {
    fields: [videoProgress.userId],
    references: [users.id],
  }),
  video: one(videos, {
    fields: [videoProgress.videoId],
    references: [videos.id],
  }),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  user: one(users, {
    fields: [enrollments.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [enrollments.courseId],
    references: [courses.id],
  }),
}));
