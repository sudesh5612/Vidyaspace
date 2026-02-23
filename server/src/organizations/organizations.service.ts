import { organizationsRepository } from './organizations.repository';
import logger from '../config/logger';
import { hasPermission, Permission } from '../utils/permissions';

/**
 * Organizations Service
 * Contains business logic for organization operations
 */

/**
 * Create new organization
 */
export const createOrganization = async (
  userId: string,
  userRole: string,
  data: {
    name: string;
    slug: string;
    description?: string;
  }
) => {
  logger.info('Creating new organization', {
    userId,
    slug: data.slug,
  });

  // Only users with MANAGE_ORGANIZATION permission can create organizations
  if (!hasPermission(userRole, Permission.MANAGE_ORGANIZATION)) {
    throw new Error('ACCESS_DENIED');
  }

  // Check if slug already exists
  const existingOrg = await organizationsRepository.findBySlug(data.slug);
  if (existingOrg) {
    throw new Error('SLUG_TAKEN');
  }

  // Create organization
  const newOrg = await organizationsRepository.create({
    name: data.name,
    slug: data.slug,
    description: data.description || null,
    createdById: userId,
  });

  // Add user as ADMIN of the organization
  await organizationsRepository.addUserToOrganization({
    userId,
    organizationId: newOrg.id,
    role: 'ADMIN',
    isActive: false,
  });

  logger.info('Organization created successfully', {
    organizationId: newOrg.id,
    userId,
  });

  return {
    id: newOrg.id,
    name: newOrg.name,
    slug: newOrg.slug,
    description: newOrg.description,
    role: 'ADMIN',
  };
};

/**
 * Get all organizations for a user
 */
export const getUserOrganizations = async (userId: string) => {
  logger.info('Fetching user organizations', { userId });

  const organizations = await organizationsRepository.findUserOrganizations(userId);

  logger.info('User organizations fetched', {
    userId,
    count: organizations.length,
  });

  return organizations;
};

/**
 * Update organization
 */
export const updateOrganization = async (
  userId: string,
  organizationId: string,
  data: {
    name: string;
    slug: string;
    description?: string;
  }
) => {
  logger.info('Updating organization', {
    organizationId,
    userId,
  });

  // Check if user has permission
  const membership = await organizationsRepository.findUserMembership(userId, organizationId);
  if (!membership) {
    throw new Error('ORG_NOT_FOUND');
  }

  // Only OWNER or ADMIN can edit
  if (!['OWNER', 'ADMIN'].includes(membership.role)) {
    throw new Error('ACCESS_DENIED');
  }

  // Check if new slug is taken by another organization
  const existingOrg = await organizationsRepository.findBySlug(data.slug);
  if (existingOrg && existingOrg.id !== organizationId) {
    throw new Error('SLUG_TAKEN');
  }

  // Update organization
  const updatedOrg = await organizationsRepository.update(organizationId, {
    name: data.name,
    slug: data.slug,
    description: data.description || null,
  });

  if (!updatedOrg) {
    throw new Error('UPDATE_FAILED');
  }

  logger.info('Organization updated successfully', {
    organizationId,
    userId,
  });

  return {
    id: updatedOrg.id,
    name: updatedOrg.name,
    slug: updatedOrg.slug,
    description: updatedOrg.description,
  };
};

/**
 * Set active organization for user
 */
export const setActiveOrganization = async (userId: string, organizationId: string) => {
  logger.info('Setting active organization', {
    userId,
    organizationId,
  });

  // Verify user is member of this organization
  const membership = await organizationsRepository.findUserMembership(userId, organizationId);
  if (!membership) {
    throw new Error('NOT_MEMBER');
  }

  // Set active organization
  await organizationsRepository.setActiveOrganization(userId, organizationId);

  logger.info('Active organization set successfully', {
    userId,
    organizationId,
    role: membership.role,
  });

  return {
    organizationId,
    userCurrentRole: membership.role,
  };
};

/**
 * Get user's active organization with role
 */
export const getUserActiveOrganization = async (userId: string) => {
  logger.info('Fetching user active organization', { userId });

  const activeOrg = await organizationsRepository.findUserActiveOrganization(userId);

  if (!activeOrg) {
    logger.info('No active organization found', { userId });
    return null;
  }

  logger.info('Active organization fetched', {
    userId,
    organizationId: activeOrg.id,
  });

  return {
    id: activeOrg.id,
    name: activeOrg.name,
    slug: activeOrg.slug,
    description: activeOrg.description,
    role: activeOrg.role,
  };
};

/**
 * Get user profile with active organization
 */
export const getUserProfile = async (userId: string, dbUser: any) => {
  logger.info('Fetching user profile', { userId });

  const activeOrg = await getUserActiveOrganization(dbUser.id);

  return {
    id: dbUser.id,
    email: dbUser.email,
    firstName: dbUser.firstName,
    lastName: dbUser.lastName,
    role: dbUser.role,
    activeOrganization: activeOrg,
    userCurrentRole: activeOrg?.role || null,
  };
};

export const organizationsService = {
  createOrganization,
  getUserOrganizations,
  updateOrganization,
  setActiveOrganization,
  getUserActiveOrganization,
  getUserProfile,
};
