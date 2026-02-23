import db from '../config/database';
import { organizations, userOrganizations, users } from '../db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * Organizations Repository
 * Handles all database operations for organizations
 */

/**
 * Find organization by slug
 */
export const findBySlug = async (slug: string) => {
  const result = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, slug))
    .limit(1);
  
  return result[0] || null;
};

/**
 * Find organization by ID
 */
export const findById = async (organizationId: string) => {
  const result = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, organizationId))
    .limit(1);
  
  return result[0] || null;
};

/**
 * Create new organization
 */
export const create = async (data: {
  name: string;
  slug: string;
  description?: string | null;
  createdById: string;
}) => {
  const result = await db
    .insert(organizations)
    .values(data)
    .returning();
  
  return result[0];
};

/**
 * Update organization
 */
export const update = async (organizationId: string, data: {
  name?: string;
  slug?: string;
  description?: string | null;
}) => {
  const result = await db
    .update(organizations)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(organizations.id, organizationId))
    .returning();
  
  return result[0] || null;
};

/**
 * Get user's organizations with role and details
 */
export const findUserOrganizations = async (userId: string) => {
  return await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      description: organizations.description,
      role: userOrganizations.role,
      isActive: userOrganizations.isActive,
      joinedAt: userOrganizations.joinedAt,
    })
    .from(userOrganizations)
    .innerJoin(organizations, eq(userOrganizations.organizationId, organizations.id))
    .where(eq(userOrganizations.userId, userId))
    .orderBy(userOrganizations.joinedAt);
};

/**
 * Find user's membership in organization
 */
export const findUserMembership = async (userId: string, organizationId: string) => {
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
 * Add user to organization
 */
export const addUserToOrganization = async (data: {
  userId: string;
  organizationId: string;
  role: typeof userOrganizations.$inferInsert.role;
  isActive?: boolean;
}) => {
  const result = await db
    .insert(userOrganizations)
    .values(data)
    .returning();
  
  return result[0];
};

/**
 * Set active organization for user
 */
export const setActiveOrganization = async (userId: string, organizationId: string) => {
  // Deactivate all user's organizations
  await db
    .update(userOrganizations)
    .set({ isActive: false })
    .where(eq(userOrganizations.userId, userId));

  // Activate selected organization
  await db
    .update(userOrganizations)
    .set({ isActive: true })
    .where(
      and(
        eq(userOrganizations.userId, userId),
        eq(userOrganizations.organizationId, organizationId)
      )
    );
};

/**
 * Get user's active organization
 */
export const findUserActiveOrganization = async (userId: string) => {
  const result = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      description: organizations.description,
      role: userOrganizations.role,
    })
    .from(userOrganizations)
    .innerJoin(organizations, eq(userOrganizations.organizationId, organizations.id))
    .where(
      and(
        eq(userOrganizations.userId, userId),
        eq(userOrganizations.isActive, true)
      )
    )
    .limit(1);
  
  return result[0] || null;
};

export const organizationsRepository = {
  findBySlug,
  findById,
  create,
  update,
  findUserOrganizations,
  findUserMembership,
  addUserToOrganization,
  setActiveOrganization,
  findUserActiveOrganization,
};
