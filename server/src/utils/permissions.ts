/**
 * Authorization and Permission System
 * 
 * This module provides a centralized, role-based access control (RBAC) system
 * for the application. It defines user roles, permissions, and utilities for
 * checking access rights.
 * 
 * Benefits:
 * - Centralized permission management
 * - Easy to add new roles or permissions
 * - Type-safe permission checks
 * - Consistent authorization across the application
 */

/**
 * User roles enum
 * Defines all possible user roles in the system
 */
export enum UserRole {
  SUPERADMIN = 'SUPERADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  ORG_ADMIN = 'ORG_ADMIN',
  TEACHER = 'TEACHER',
  INSTRUCTOR = 'INSTRUCTOR',
  EDUCATOR = 'EDUCATOR',
  STUDENT = 'STUDENT',
  MEMBER = 'MEMBER',
  GUEST = 'GUEST'
}

/**
 * Permission enum - defines all available permissions in the system
 */
export enum Permission {
  // Test management permissions
  CREATE_TEST = 'CREATE_TEST',
  EDIT_TEST = 'EDIT_TEST',
  DELETE_TEST = 'DELETE_TEST',
  VIEW_ALL_TESTS = 'VIEW_ALL_TESTS',
  GRADE_TESTS = 'GRADE_TESTS',
  
  // User and organization management
  MANAGE_USERS = 'MANAGE_USERS',
  MANAGE_ORGANIZATION = 'MANAGE_ORGANIZATION',
  INVITE_USERS = 'INVITE_USERS',
  
  // Course management
  MANAGE_COURSES = 'MANAGE_COURSES',
  CREATE_COURSE = 'CREATE_COURSE',
  EDIT_COURSE = 'EDIT_COURSE',
  DELETE_COURSE = 'DELETE_COURSE',
  VIEW_ALL_COURSES = 'VIEW_ALL_COURSES',
  
  // Student permissions
  TAKE_TEST = 'TAKE_TEST',
  VIEW_OWN_RESULTS = 'VIEW_OWN_RESULTS',
  ENROLL_COURSE = 'ENROLL_COURSE',
  
  // Proctoring permissions
  PROCTOR_TESTS = 'PROCTOR_TESTS',
  ADMIN_PROCTORING = 'ADMIN_PROCTORING',
  
  // Analytics and reporting
  VIEW_ANALYTICS = 'VIEW_ANALYTICS',
  VIEW_ALL_SUBMISSIONS = 'VIEW_ALL_SUBMISSIONS',
  
  // Question management
  CREATE_QUESTION = 'CREATE_QUESTION',
  EDIT_QUESTION = 'EDIT_QUESTION',
  DELETE_QUESTION = 'DELETE_QUESTION',
}

/**
 * Role-based permissions mapping
 * Maps each user role to their allowed permissions
 */
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPERADMIN]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.DELETE_TEST,
    Permission.VIEW_ALL_TESTS,
    Permission.GRADE_TESTS,
    Permission.MANAGE_USERS,
    Permission.MANAGE_ORGANIZATION,
    Permission.INVITE_USERS,
    Permission.MANAGE_COURSES,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.DELETE_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING,
    Permission.VIEW_ANALYTICS,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
    Permission.DELETE_QUESTION,
  ],
  [UserRole.SUPER_ADMIN]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.DELETE_TEST,
    Permission.VIEW_ALL_TESTS,
    Permission.GRADE_TESTS,
    Permission.MANAGE_USERS,
    Permission.MANAGE_ORGANIZATION,
    Permission.INVITE_USERS,
    Permission.MANAGE_COURSES,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.DELETE_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING,
    Permission.VIEW_ANALYTICS,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
    Permission.DELETE_QUESTION,
  ],
  [UserRole.ADMIN]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.DELETE_TEST,
    Permission.VIEW_ALL_TESTS,
    Permission.GRADE_TESTS,
    Permission.MANAGE_USERS,
    Permission.INVITE_USERS,
    Permission.MANAGE_COURSES,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.DELETE_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING,
    Permission.VIEW_ANALYTICS,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
    Permission.DELETE_QUESTION,
  ],
  [UserRole.ORG_ADMIN]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.DELETE_TEST,
    Permission.VIEW_ALL_TESTS,
    Permission.GRADE_TESTS,
    Permission.MANAGE_USERS,
    Permission.INVITE_USERS,
    Permission.MANAGE_COURSES,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.DELETE_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING,
    Permission.VIEW_ANALYTICS,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
    Permission.DELETE_QUESTION,
  ],
  [UserRole.TEACHER]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.DELETE_TEST,
    Permission.VIEW_ALL_TESTS,
    Permission.GRADE_TESTS,
    Permission.MANAGE_COURSES,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.DELETE_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING,
    Permission.VIEW_ANALYTICS,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
    Permission.DELETE_QUESTION,
  ],
  [UserRole.INSTRUCTOR]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.GRADE_TESTS,
    Permission.VIEW_ALL_TESTS,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
  ],
  [UserRole.EDUCATOR]: [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.GRADE_TESTS,
    Permission.VIEW_ALL_TESTS,
    Permission.CREATE_COURSE,
    Permission.EDIT_COURSE,
    Permission.VIEW_ALL_COURSES,
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
    Permission.PROCTOR_TESTS,
    Permission.VIEW_ALL_SUBMISSIONS,
    Permission.CREATE_QUESTION,
    Permission.EDIT_QUESTION,
  ],
  [UserRole.STUDENT]: [
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
  ],
  [UserRole.MEMBER]: [
    Permission.TAKE_TEST,
    Permission.VIEW_OWN_RESULTS,
    Permission.ENROLL_COURSE,
  ],
  [UserRole.GUEST]: [
    Permission.TAKE_TEST,
  ]
};

/**
 * Check if a role has a specific permission
 * 
 * @param role - The user's role (string)
 * @param permission - The permission to check
 * @returns true if the role has the permission, false otherwise
 * 
 * @example
 * ```typescript
 * if (hasPermission(user.organizationRole, Permission.CREATE_TEST)) {
 *   // User can create tests
 * }
 * ```
 */
export function hasPermission(role: string | undefined, permission: Permission): boolean {
  if (!role) return false;
  
  const normalizedRole = role.toUpperCase() as UserRole;
  const rolePermissions = ROLE_PERMISSIONS[normalizedRole];
  
  return rolePermissions?.includes(permission) || false;
}

/**
 * Check if a role has ANY of the specified permissions
 * 
 * @param role - The user's role
 * @param permissions - Array of permissions to check
 * @returns true if the role has at least one of the permissions
 * 
 * @example
 * ```typescript
 * if (hasAnyPermission(user.role, [Permission.ADMIN_PROCTORING, Permission.PROCTOR_TESTS])) {
 *   // User can proctor
 * }
 * ```
 */
export function hasAnyPermission(role: string | undefined, permissions: Permission[]): boolean {
  return permissions.some(permission => hasPermission(role, permission));
}

/**
 * Check if a role has ALL of the specified permissions
 * 
 * @param role - The user's role
 * @param permissions - Array of permissions to check
 * @returns true if the role has all of the permissions
 * 
 * @example
 * ```typescript
 * if (hasAllPermissions(user.role, [Permission.CREATE_TEST, Permission.EDIT_TEST])) {
 *   // User can both create and edit tests
 * }
 * ```
 */
export function hasAllPermissions(role: string | undefined, permissions: Permission[]): boolean {
  return permissions.every(permission => hasPermission(role, permission));
}

/**
 * Get all roles that have a specific permission
 * 
 * @param permission - The permission to check
 * @returns Array of roles that have the permission
 * 
 * @example
 * ```typescript
 * const rolesWithAccess = getRolesWithPermission(Permission.CREATE_TEST);
 * // Returns: [UserRole.ADMIN, UserRole.TEACHER, ...]
 * ```
 */
export function getRolesWithPermission(permission: Permission): UserRole[] {
  return (Object.keys(ROLE_PERMISSIONS) as UserRole[])
    .filter(role => ROLE_PERMISSIONS[role].includes(permission));
}

/**
 * Get all permissions for a specific role
 * 
 * @param role - The user's role
 * @returns Array of permissions for the role
 * 
 * @example
 * ```typescript
 * const permissions = getPermissionsForRole(UserRole.TEACHER);
 * ```
 */
export function getPermissionsForRole(role: string | undefined): Permission[] {
  if (!role) return [];
  
  const normalizedRole = role.toUpperCase() as UserRole;
  return ROLE_PERMISSIONS[normalizedRole] || [];
}

/**
 * Check if a user can view all submissions (teacher/admin feature)
 * 
 * @param role - The user's organization role
 * @returns true if user can view all submissions
 */
export function canViewAllSubmissions(role: string | undefined): boolean {
  return hasPermission(role, Permission.VIEW_ALL_SUBMISSIONS);
}

/**
 * Check if a user can manage courses
 * 
 * @param role - The user's organization role
 * @returns true if user can manage courses
 */
export function canManageCourses(role: string | undefined): boolean {
  return hasPermission(role, Permission.MANAGE_COURSES);
}

/**
 * Check if a user can manage tests
 * 
 * @param role - The user's organization role
 * @returns true if user can create/edit/delete tests
 */
export function canManageTests(role: string | undefined): boolean {
  return hasAnyPermission(role, [
    Permission.CREATE_TEST,
    Permission.EDIT_TEST,
    Permission.DELETE_TEST
  ]);
}

/**
 * Check if a user can proctor tests
 * 
 * @param role - The user's organization role
 * @returns true if user can proctor tests
 */
export function canProctorTests(role: string | undefined): boolean {
  return hasAnyPermission(role, [
    Permission.PROCTOR_TESTS,
    Permission.ADMIN_PROCTORING
  ]);
}

/**
 * Get user-friendly permission description
 * 
 * @param permission - The permission to describe
 * @returns Human-readable description of the permission
 */
export function getPermissionDescription(permission: Permission): string {
  const descriptions: Record<Permission, string> = {
    [Permission.CREATE_TEST]: 'Create new tests',
    [Permission.EDIT_TEST]: 'Edit existing tests',
    [Permission.DELETE_TEST]: 'Delete tests',
    [Permission.VIEW_ALL_TESTS]: 'View all tests in organization',
    [Permission.GRADE_TESTS]: 'Grade and review test submissions',
    [Permission.MANAGE_USERS]: 'Manage user accounts and roles',
    [Permission.MANAGE_ORGANIZATION]: 'Manage organization settings',
    [Permission.INVITE_USERS]: 'Invite users to organization',
    [Permission.MANAGE_COURSES]: 'Manage courses and curricula',
    [Permission.CREATE_COURSE]: 'Create new courses',
    [Permission.EDIT_COURSE]: 'Edit existing courses',
    [Permission.DELETE_COURSE]: 'Delete courses',
    [Permission.VIEW_ALL_COURSES]: 'View all courses in organization',
    [Permission.TAKE_TEST]: 'Take tests as a student',
    [Permission.VIEW_OWN_RESULTS]: 'View own test results',
    [Permission.ENROLL_COURSE]: 'Enroll in courses',
    [Permission.PROCTOR_TESTS]: 'Monitor and proctor test sessions',
    [Permission.ADMIN_PROCTORING]: 'Access administrative proctoring controls',
    [Permission.VIEW_ANALYTICS]: 'View analytics and reporting data',
    [Permission.VIEW_ALL_SUBMISSIONS]: 'View all student submissions',
    [Permission.CREATE_QUESTION]: 'Create new questions',
    [Permission.EDIT_QUESTION]: 'Edit existing questions',
    [Permission.DELETE_QUESTION]: 'Delete questions',
  };
  
  return descriptions[permission] || permission;
}

/**
 * Middleware helper: Require specific permission
 * Throws an error if user doesn't have the permission
 * 
 * @param role - The user's role
 * @param permission - Required permission
 * @throws Error if permission is not granted
 * 
 * @example
 * ```typescript
 * requirePermission(user.organizationRole, Permission.CREATE_TEST);
 * ```
 */
export function requirePermission(role: string | undefined, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Access denied: Missing required permission (${permission})`);
  }
}

/**
 * Middleware helper: Require any of the specified permissions
 * Throws an error if user doesn't have any of the permissions
 * 
 * @param role - The user's role
 * @param permissions - Array of acceptable permissions
 * @throws Error if none of the permissions are granted
 */
export function requireAnyPermission(role: string | undefined, permissions: Permission[]): void {
  if (!hasAnyPermission(role, permissions)) {
    throw new Error(`Access denied: Missing required permissions`);
  }
}

/**
 * Middleware helper: Require all of the specified permissions
 * Throws an error if user doesn't have all of the permissions
 * 
 * @param role - The user's role
 * @param permissions - Array of required permissions
 * @throws Error if any permission is missing
 */
export function requireAllPermissions(role: string | undefined, permissions: Permission[]): void {
  if (!hasAllPermissions(role, permissions)) {
    throw new Error(`Access denied: Missing one or more required permissions`);
  }
}

/**
 * Check if a user is an admin or teacher (backward compatibility helper)
 * @deprecated Use hasPermission or canViewAllSubmissions instead
 */
export function isAdminOrTeacher(role: string | undefined): boolean {
  return canViewAllSubmissions(role);
}

/**
 * Check if a user is a student (backward compatibility helper)
 * @deprecated Use hasPermission checks instead
 */
export function isStudent(role: string | undefined): boolean {
  if (!role) return false;
  const normalizedRole = role.toUpperCase();
  return normalizedRole === 'STUDENT' || normalizedRole === 'MEMBER' || normalizedRole === 'GUEST';
}
