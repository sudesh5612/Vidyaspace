import { userRepository } from './users.repository';

/**
 * Get user by Clerk ID
 */
export const getUserByClerkId = async (clerkId: string) => {
  return await userRepository.findByClerkId(clerkId);
};

/**
 * Get user by ID
 */
export const getUserById = async (id: string) => {
  return await userRepository.findById(id);
};

/**
 * Get user by email
 */
export const getUserByEmail = async (email: string) => {
  return await userRepository.findByEmail(email);
};

/**
 * Create a new user
 */
export const createUser = async (userData: any) => {
  // Add business logic here (validation, transformation, etc.)
  return await userRepository.create(userData);
};

/**
 * Update user
 */
export const updateUser = async (id: string, userData: any) => {
  // Add business logic here (validation, authorization, etc.)
  return await userRepository.update(id, userData);
};

/**
 * Delete user (soft delete)
 */
export const deleteUser = async (id: string) => {
  return await userRepository.delete(id);
};

/**
 * Get all users with pagination
 */
export const getAllUsers = async (page: number = 1, limit: number = 10) => {
  const offset = (page - 1) * limit;
  return await userRepository.findAll(limit, offset);
};

/**
 * Get user detailed profile with active organization
 */
export const getUserDetailedProfile = async (userId: string) => {
  const userWithOrg = await userRepository.findUserWithActiveOrganization(userId);
  
  if (!userWithOrg) {
    return null;
  }

  return {
    ...userWithOrg.user,
    activeOrganization: userWithOrg.activeOrganization || null,
    organizationRole: userWithOrg.organizationRole || null,
    joinedAt: userWithOrg.joinedAt || null,
  };
};

export const userService = {
  getUserByClerkId,
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  deleteUser,
  getAllUsers,
  getUserDetailedProfile,
};
