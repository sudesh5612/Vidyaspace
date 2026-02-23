import db from '../config/database';
import { users, userOrganizations, organizations } from '../db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * Find user by Clerk ID
 */
export const findByClerkId = async (clerkId: string) => {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);

  return result[0] || null;
};

/**
 * Find user by ID
 */
export const findById = async (id: string) => {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return result[0] || null;
};

/**
 * Find user by email
 */
export const findByEmail = async (email: string) => {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return result[0] || null;
};

/**
 * Create a new user
 */
export const create = async (userData: typeof users.$inferInsert) => {
  const result = await db
    .insert(users)
    .values(userData)
    .returning();

  return result[0];
};

/**
 * Update user
 */
export const update = async (id: string, userData: Partial<typeof users.$inferInsert>) => {
  const result = await db
    .update(users)
    .set(userData)
    .where(eq(users.id, id))
    .returning();

  return result[0] || null;
};

/**
 * Delete user (soft delete by setting isActive to false)
 */
export const deleteUser = async (id: string) => {
  const result = await db
    .update(users)
    .set({ isActive: false })
    .where(eq(users.id, id))
    .returning();

  return result[0] || null;
};

/**
 * Get all users with pagination
 */
export const findAll = async (limit: number = 10, offset: number = 0) => {
  return await db
    .select()
    .from(users)
    .limit(limit)
    .offset(offset);
};

/**
 * Get active users count
 */
export const getActiveCount = async () => {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.isActive, true));

  return result.length;
};

/**
 * Find user with active organization details
 */
export const findUserWithActiveOrganization = async (userId: string) => {
  const result = await db
    .select({
      user: {
        id: users.id,
        clerkId: users.clerkId,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      },
      activeOrganization: {
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        description: organizations.description,
      },
      organizationRole: userOrganizations.role,
      joinedAt: userOrganizations.joinedAt,
    })
    .from(users)
    .leftJoin(
      userOrganizations,
      and(
        eq(users.id, userOrganizations.userId),
        eq(userOrganizations.isActive, true)
      )
    )
    .leftJoin(organizations, eq(userOrganizations.organizationId, organizations.id))
    .where(eq(users.id, userId))
    .limit(1);

  return result[0] || null;
};

export const userRepository = {
  findByClerkId,
  findById,
  findByEmail,
  create,
  update,
  delete: deleteUser,
  findAll,
  getActiveCount,
  findUserWithActiveOrganization,
};
