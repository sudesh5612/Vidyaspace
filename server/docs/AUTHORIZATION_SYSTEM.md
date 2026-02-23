# Authorization & Permission System

## Overview

This document describes the centralized Role-Based Access Control (RBAC) system implemented for the CbeesTest API. The permission system replaces hardcoded role checks throughout the codebase with a flexible, maintainable authorization framework.

## Location

The permission system is located at: [src/utils/permissions.ts](../src/utils/permissions.ts)

## Key Concepts

### 1. User Roles

The system defines the following user roles:

- **SUPERADMIN / SUPER_ADMIN**: System-wide administrator
- **ADMIN**: Organization administrator
- **ORG_ADMIN**: Organization-level admin
- **TEACHER**: Can create and manage tests, courses, and grade submissions
- **INSTRUCTOR**: Can create tests and courses, limited admin features
- **EDUCATOR**: Similar to instructor with fewer permissions
- **STUDENT**: Can take tests and view their own results
- **MEMBER**: Basic member access
- **GUEST**: Limited guest access

### 2. Permissions

Permissions define specific actions users can perform:

#### Test Management
- `CREATE_TEST` - Create new tests
- `EDIT_TEST` - Edit existing tests
- `DELETE_TEST` - Delete tests
- `VIEW_ALL_TESTS` - View all tests in organization
- `GRADE_TESTS` - Grade and review submissions

#### Organization & User Management
- `MANAGE_USERS` - Manage user accounts and roles
- `MANAGE_ORGANIZATION` - Manage organization settings
- `INVITE_USERS` - Invite users to organization

#### Course Management
- `MANAGE_COURSES` - Full course management
- `CREATE_COURSE` - Create new courses
- `EDIT_COURSE` - Edit existing courses
- `DELETE_COURSE` - Delete courses
- `VIEW_ALL_COURSES` - View all courses

#### Student Permissions
- `TAKE_TEST` - Take tests as a student
- `VIEW_OWN_RESULTS` - View own test results
- `ENROLL_COURSE` - Enroll in courses

#### Proctoring
- `PROCTOR_TESTS` - Monitor and proctor test sessions
- `ADMIN_PROCTORING` - Administrative proctoring controls

#### Analytics & Reporting
- `VIEW_ANALYTICS` - View analytics and reports
- `VIEW_ALL_SUBMISSIONS` - View all student submissions

#### Question Management
- `CREATE_QUESTION` - Create questions
- `EDIT_QUESTION` - Edit questions
- `DELETE_QUESTION` - Delete questions

## Usage

### Basic Permission Check

```typescript
import { hasPermission, Permission } from '../utils/permissions';

// Check if user can create tests
if (hasPermission(user.organizationRole, Permission.CREATE_TEST)) {
  // Allow test creation
}
```

### Multiple Permission Checks

```typescript
import { hasAnyPermission, hasAllPermissions, Permission } from '../utils/permissions';

// Check if user has ANY of the specified permissions
if (hasAnyPermission(user.role, [Permission.ADMIN_PROCTORING, Permission.PROCTOR_TESTS])) {
  // User can proctor tests
}

// Check if user has ALL of the specified permissions
if (hasAllPermissions(user.role, [Permission.CREATE_TEST, Permission.EDIT_TEST])) {
  // User can both create and edit tests
}
```

### Convenience Functions

```typescript
import { 
  canViewAllSubmissions, 
  canManageCourses, 
  canManageTests,
  canProctorTests 
} from '../utils/permissions';

// Check if user can view all submissions (teacher/admin feature)
if (canViewAllSubmissions(user.organizationRole)) {
  // Show all submissions
}

// Check if user can manage courses
if (canManageCourses(user.organizationRole)) {
  // Show course management options
}
```

### Required Permissions (Throws Errors)

```typescript
import { requirePermission, requireAnyPermission, Permission } from '../utils/permissions';

// Throw error if user doesn't have permission
requirePermission(user.organizationRole, Permission.CREATE_TEST);

// Throw error if user doesn't have any of the permissions
requireAnyPermission(user.organizationRole, [Permission.EDIT_TEST, Permission.DELETE_TEST]);
```

## Migration Guide

### Before (Hardcoded Role Check)
```typescript
// ❌ Old way - hardcoded role check
if (user.organizationRole === 'ADMIN' || user.organizationRole === 'TEACHER') {
  // Allow access
}
```

### After (Permission-Based)
```typescript
// ✅ New way - permission-based check
import { canViewAllSubmissions } from '../utils/permissions';

if (canViewAllSubmissions(user.organizationRole)) {
  // Allow access
}
```

## Examples from Codebase

### Test Submissions Controller

```typescript
// src/tests/tests.controller.ts
import { canViewAllSubmissions } from "../utils/permissions";

export const getTestSubmissions = async (req: Request, res: Response) => {
  const user = req.user;
  
  // Use permission check instead of hardcoded roles
  if (canViewAllSubmissions(user.organizationRole)) {
    // Admin/Teacher: Get all submissions
    const result = await testsService.getTestSubmissions(...);
    submissions = result.submissions;
  } else {
    // Student: Only their own submission
    const submission = await testsService.getMySubmission(...);
    if (submission) submissions = [submission];
  }
  
  sendSuccess(res, { submissions }, "Test submissions retrieved successfully");
};
```

### Tests Service

```typescript
// src/tests/tests.service.ts
import { canViewAllSubmissions, hasPermission, Permission } from "../utils/permissions";

export const createTest = async (...) => {
  // Check permission to create test
  const canCreateTest = hasPermission(userRole, Permission.CREATE_TEST);
  
  if (!canCreateTest) {
    throw new Error("Access denied. Only admins and teachers can create tests.");
  }
  
  // ... rest of logic
};
```

### Courses Service

```typescript
// src/courses/courses.service.ts
import { canManageCourses } from "../utils/permissions";

export const getCourses = async (user: any, activeOrganization: any) => {
  const membership = await coursesRepository.findUserOrgMembership(...);
  const userRole = membership?.role || 'STUDENT';
  
  // Use permission check
  const canManage = canManageCourses(userRole);
  
  return {
    user,
    activeOrganization,
    courses,
    canManage, // Send to frontend
  };
};
```

## Adding New Roles or Permissions

### Adding a New Permission

1. Add the permission to the `Permission` enum:
```typescript
export enum Permission {
  // ... existing permissions
  NEW_PERMISSION = 'NEW_PERMISSION',
}
```

2. Update `ROLE_PERMISSIONS` mapping to assign it to appropriate roles:
```typescript
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.ADMIN]: [
    // ... existing permissions
    Permission.NEW_PERMISSION,
  ],
  // ... other roles
};
```

3. Add a description in `getPermissionDescription`:
```typescript
[Permission.NEW_PERMISSION]: 'Description of new permission',
```

### Adding a New Role

1. Add the role to the `UserRole` enum:
```typescript
export enum UserRole {
  // ... existing roles
  NEW_ROLE = 'NEW_ROLE',
}
```

2. Add permissions for the new role in `ROLE_PERMISSIONS`:
```typescript
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  // ... existing roles
  [UserRole.NEW_ROLE]: [
    Permission.PERMISSION_1,
    Permission.PERMISSION_2,
    // ... add appropriate permissions
  ],
};
```

## Benefits

### 1. **Centralized Authorization**
- All permission logic in one place
- Easy to understand and maintain
- Consistent across the application

### 2. **Flexible & Scalable**
- Easy to add new roles or permissions
- No need to update multiple files
- Role-permission mapping is explicit

### 3. **Type-Safe**
- TypeScript enums provide autocomplete
- Compile-time checks for invalid permissions
- Reduced runtime errors

### 4. **Maintainable**
- No scattered hardcoded role checks
- Clear permission requirements
- Easy to audit access control

### 5. **Future-Proof**
- Easy to extend for new features
- Supports complex permission hierarchies
- Ready for role-based UI rendering

## Testing Permissions

```typescript
import { hasPermission, Permission, UserRole } from '../utils/permissions';

// Test if TEACHER can create tests
console.log(hasPermission('TEACHER', Permission.CREATE_TEST)); // true

// Test if STUDENT can create tests
console.log(hasPermission('STUDENT', Permission.CREATE_TEST)); // false

// Get all roles with a specific permission
import { getRolesWithPermission } from '../utils/permissions';
const rolesWithAccess = getRolesWithPermission(Permission.CREATE_TEST);
// Returns: [UserRole.ADMIN, UserRole.TEACHER, ...]
```

## Frontend Integration

The permission system can be used in the frontend as well:

```typescript
// Frontend code
import { hasPermission, Permission } from '@/utils/permissions';

function TestManagementUI({ user }) {
  const canCreate = hasPermission(user.organizationRole, Permission.CREATE_TEST);
  const canEdit = hasPermission(user.organizationRole, Permission.EDIT_TEST);
  
  return (
    <div>
      {canCreate && <button>Create Test</button>}
      {canEdit && <button>Edit Test</button>}
    </div>
  );
}
```

## Best Practices

1. **Always use permission checks instead of role checks**
   - ✅ `if (hasPermission(role, Permission.CREATE_TEST))`
   - ❌ `if (role === 'ADMIN' || role === 'TEACHER')`

2. **Use convenience functions when available**
   - ✅ `if (canViewAllSubmissions(role))`
   - ❌ `if (hasPermission(role, Permission.VIEW_ALL_SUBMISSIONS))`

3. **Document permission requirements**
   ```typescript
   /**
    * Create a new test
    * @requires Permission.CREATE_TEST
    */
   export const createTest = async (...) => {
     requirePermission(userRole, Permission.CREATE_TEST);
     // ...
   }
   ```

4. **Handle permission errors gracefully**
   ```typescript
   try {
     requirePermission(userRole, Permission.DELETE_TEST);
     // ... delete logic
   } catch (error) {
     return sendBadRequest(res, "Access denied", "INSUFFICIENT_PERMISSIONS");
   }
   ```

## Security Considerations

- **Never trust client-side permission checks alone** - Always validate on the server
- **Check permissions at the service layer** - Not just in controllers
- **Log permission denials** - For security auditing
- **Use specific permissions** - Avoid overly broad permissions
- **Regular permission audits** - Review role-permission mappings periodically

## Troubleshooting

### Permission check returns false unexpectedly

1. Verify the role string is correct (case-sensitive)
2. Check if the role is defined in `UserRole` enum
3. Ensure the role has the permission in `ROLE_PERMISSIONS`
4. Check if the permission exists in the `Permission` enum

### Adding a permission doesn't work

1. Make sure you added it to the `Permission` enum
2. Update `ROLE_PERMISSIONS` for all relevant roles
3. Restart the TypeScript compiler/server
4. Clear any caching layers

## Related Files

- [src/utils/permissions.ts](../src/utils/permissions.ts) - Main permission system
- [src/tests/tests.controller.ts](../src/tests/tests.controller.ts) - Controller examples
- [src/tests/tests.service.ts](../src/tests/tests.service.ts) - Service examples
- [src/courses/courses.service.ts](../src/courses/courses.service.ts) - Course permission usage
- [src/organizations/organizations.service.ts](../src/organizations/organizations.service.ts) - Organization permissions
- [src/livekit/livekit.service.ts](../src/livekit/livekit.service.ts) - Proctoring permissions

## Summary

The new authorization system provides a robust, maintainable, and scalable approach to access control. By replacing hardcoded role checks with permission-based authorization, the codebase is now easier to maintain, extend, and audit. All changes have been applied consistently across the application, and no TypeScript errors were introduced.
