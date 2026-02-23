// src/modules/teacher/teacher.repository.ts
import db  from '../config/database';
import { teachers } from '../db/schema/teacher';
import { eq } from 'drizzle-orm';

export const teacherRepository = {
  // Create a new teacher
  createTeacher: async ({
    name,
    email,
    organizationId,
    userId,
  }: {
    name: string;
    email: string;
    organizationId: string;
    userId: string;
  }) => {
    const [teacher] = await db
      .insert(teachers)
      .values({
        name,
        email,
        organizationId,
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return teacher;
  },

  // Get a teacher by ID
  getTeacherById: async (id: string) => {
    const [teacher] = await db
      .select()
      .from(teachers)
      .where(eq(teachers.id, id))
      .limit(1);

    return teacher ?? null;
  },

  // List all teachers for an organization
  listByOrganization: async (organizationId: string) => {
    return await db
      .select()
      .from(teachers)
      .where(eq(teachers.organizationId, organizationId));
  },

  // Update teacher
  updateTeacher: async (
    id: string,
    data: Partial<{
      name: string;
      email: string;
    }>
  ) => {
    const [updated] = await db
      .update(teachers)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(teachers.id, id))
      .returning();

    return updated ?? null;
  },

  // Delete teacher
  deleteTeacher: async (id: string) => {
    const [deleted] = await db
      .delete(teachers)
      .where(eq(teachers.id, id))
      .returning();

    return deleted ?? null;
  },
};
