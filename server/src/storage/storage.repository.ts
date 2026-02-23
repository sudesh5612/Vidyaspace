// src/modules/storage/storage.repository.ts
import db from "../config/database";
import { storageFiles } from "../db/schema/storage";
import { eq, and } from "drizzle-orm";

export const storageRepository = {
  createFile: async (data: {
    filename: string;
    s3Key: string;
    url: string;
    userId: string;
    organizationId: string;
    size: number;
    type: string;
    category?: string;
  }) => {
    const [file] = await db
      .insert(storageFiles)
      .values({
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return file;
  },

  getFileById: async (id: string) => {
    const [file] = await db
      .select()
      .from(storageFiles)
      .where(eq(storageFiles.id, id))
      .limit(1);

    return file ?? null;
  },

  getFilesByOrganization: async (organizationId: string, category?: string) => {
    const conditions = category
      ? and(
          eq(storageFiles.organizationId, organizationId),
          eq(storageFiles.category, category)
        )
      : eq(storageFiles.organizationId, organizationId);

    return db
      .select()
      .from(storageFiles)
      .where(conditions)
      .orderBy(storageFiles.createdAt);
  },

  deleteFile: async (id: string) => {
    const [file] = await db
      .delete(storageFiles)
      .where(eq(storageFiles.id, id))
      .returning();

    return file ?? null;
  },
};
