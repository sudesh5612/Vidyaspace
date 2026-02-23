import db from '../config/database';
import { users, organizations, userOrganizations } from '../db/schema';
import { eq } from 'drizzle-orm';
import { clerkClient } from '@clerk/express';

/**
 * User Sync Repository
 * Handles database operations for user synchronization
 */

/**
 * Find user by Clerk ID
 */
export const findUserByClerkId = async (clerkId: string) => {
  return await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
};

/**
 * Create a new user
 */
export const createUser = async (userData: typeof users.$inferInsert) => {
  const [newUser] = await db
    .insert(users)
    .values(userData)
    .returning();
  
  return newUser;
};

/**
 * Find organization by slug
 */
export const findOrgBySlug = async (slug: string) => {
  return await db.query.organizations.findFirst({
    where: eq(organizations.slug, slug),
  });
};

/**
 * Create organization
 */
export const createOrganization = async (orgData: typeof organizations.$inferInsert) => {
  const [newOrg] = await db
    .insert(organizations)
    .values(orgData)
    .returning();
  
  return newOrg;
};

/**
 * Assign user to organization
 */
export const assignUserToOrganization = async (
  userId: string,
  organizationId: string,
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' = 'STUDENT'
) => {
  const [membership] = await db
    .insert(userOrganizations)
    .values({
      userId,
      organizationId,
      role,
      isActive: true,
    })
    .returning();
  
  return membership;
};

/**
 * Create user with default organization assignment (transaction)
 */
export const createUserWithDefaultOrg = async (
  userData: typeof users.$inferInsert,
  defaultOrgSlug: string,
  defaultOrgName: string
) => {
  return await db.transaction(async (tx) => {
    // Create new user
    const [newUser] = await tx
      .insert(users)
      .values(userData)
      .returning();

    // Check if default organization exists
    let defaultOrg = await tx.query.organizations.findFirst({
      where: eq(organizations.slug, defaultOrgSlug),
    });

    // Create default organization if it doesn't exist
    if (!defaultOrg) {
      const [newOrg] = await tx
        .insert(organizations)
        .values({
          name: defaultOrgName,
          slug: defaultOrgSlug,
          description: 'Default platform organization for new users',
          domain: null,
          settings: {},
          maxMembers: null, // Unlimited for default org
          createdById: newUser.id,
        })
        .returning();

      defaultOrg = newOrg;
    }

    // Assign user to default organization
    await tx.insert(userOrganizations).values({
      userId: newUser.id,
      organizationId: defaultOrg.id,
      role: 'STUDENT',
      isActive: true,
    });

    return { user: newUser, organization: defaultOrg };
  });
};

export const userSyncRepository = {
  findUserByClerkId,
  createUser,
  findOrgBySlug,
  createOrganization,
  assignUserToOrganization,
  createUserWithDefaultOrg,
};
