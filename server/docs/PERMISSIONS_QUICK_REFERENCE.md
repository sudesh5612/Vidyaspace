# Permission System - Quick Reference

## Import Statement

```typescript
import { hasPermission, Permission, canViewAllSubmissions } from '../utils/permissions';
```

## Quick Checks

| Function | Use Case | Example |
|----------|----------|---------|
| `hasPermission(role, permission)` | Check single permission | `hasPermission(user.role, Permission.CREATE_TEST)` |
| `hasAnyPermission(role, [permissions])` | Check if user has ANY permission | `hasAnyPermission(role, [Permission.EDIT_TEST, Permission.DELETE_TEST])` |
| `hasAllPermissions(role, [permissions])` | Check if user has ALL permissions | `hasAllPermissions(role, [Permission.CREATE_TEST, Permission.EDIT_TEST])` |
| `canViewAllSubmissions(role)` | Check admin/teacher access to submissions | `canViewAllSubmissions(user.organizationRole)` |
| `canManageCourses(role)` | Check course management permission | `canManageCourses(user.organizationRole)` |
| `canManageTests(role)` | Check test management permission | `canManageTests(user.organizationRole)` |
| `canProctorTests(role)` | Check proctoring permission | `canProctorTests(user.organizationRole)` |

## Common Patterns

### Replace Hardcoded Role Checks

```typescript
// ❌ Before
if (user.organizationRole === 'ADMIN' || user.organizationRole === 'TEACHER') {
  // Do something
}

// ✅ After
if (canViewAllSubmissions(user.organizationRole)) {
  // Do something
}
```

### Service Layer Permission Check

```typescript
// ✅ Check permission and throw error if denied
const canCreate = hasPermission(userRole, Permission.CREATE_TEST);
if (!canCreate) {
  throw new Error("Access denied");
}
```

### Controller Layer with Multiple Roles

```typescript
// ✅ Split logic based on permissions
if (canViewAllSubmissions(user.organizationRole)) {
  // Admin/Teacher logic
  const allSubmissions = await service.getAllSubmissions();
  return sendSuccess(res, { submissions: allSubmissions });
} else {
  // Student logic
  const mySubmission = await service.getMySubmission(user.id);
  return sendSuccess(res, { submissions: mySubmission ? [mySubmission] : [] });
}
```

## All Permissions

### Test Permissions
- `CREATE_TEST`
- `EDIT_TEST`
- `DELETE_TEST`
- `VIEW_ALL_TESTS`
- `GRADE_TESTS`

### Course Permissions
- `MANAGE_COURSES`
- `CREATE_COURSE`
- `EDIT_COURSE`
- `DELETE_COURSE`
- `VIEW_ALL_COURSES`

### User/Org Permissions
- `MANAGE_USERS`
- `MANAGE_ORGANIZATION`
- `INVITE_USERS`

### Student Permissions
- `TAKE_TEST`
- `VIEW_OWN_RESULTS`
- `ENROLL_COURSE`

### Proctoring Permissions
- `PROCTOR_TESTS`
- `ADMIN_PROCTORING`

### Analytics Permissions
- `VIEW_ANALYTICS`
- `VIEW_ALL_SUBMISSIONS`

### Question Permissions
- `CREATE_QUESTION`
- `EDIT_QUESTION`
- `DELETE_QUESTION`

## Role Hierarchy

| Role | Key Permissions |
|------|----------------|
| SUPERADMIN | All permissions |
| ADMIN | All except MANAGE_ORGANIZATION |
| TEACHER | Test/Course management, Grading, Proctoring |
| INSTRUCTOR | Test/Course creation, Grading |
| EDUCATOR | Test/Course creation, Grading (limited) |
| STUDENT | Take tests, View own results |
| MEMBER | Take tests, View own results |
| GUEST | Take tests only |

## Migration Checklist

When replacing hardcoded role checks:

- [ ] Import permission utilities
- [ ] Replace role string comparisons with `hasPermission()` or convenience functions
- [ ] Test with different roles
- [ ] Remove old hardcoded checks
- [ ] Update any related tests

## Examples by File

### tests.controller.ts
```typescript
import { canViewAllSubmissions } from "../utils/permissions";

if (canViewAllSubmissions(user.organizationRole)) {
  // Admin/Teacher: all submissions
} else {
  // Student: own submission only
}
```

### tests.service.ts
```typescript
import { hasPermission, Permission, canViewAllSubmissions } from "../utils/permissions";

const canCreate = hasPermission(userRole, Permission.CREATE_TEST);
const canViewAll = canViewAllSubmissions(userRole);
```

### courses.service.ts
```typescript
import { canManageCourses } from "../utils/permissions";

const canManage = canManageCourses(userRole);
```

### organizations.service.ts
```typescript
import { hasPermission, Permission } from "../utils/permissions";

if (!hasPermission(userRole, Permission.MANAGE_ORGANIZATION)) {
  throw new Error('ACCESS_DENIED');
}
```

### livekit.service.ts
```typescript
import { canProctorTests } from "../utils/permissions";

const isProctorOrAdmin = role === 'proctor' || role === 'admin' || canProctorTests(role);
```

## Common Mistakes to Avoid

### ❌ Don't hardcode roles
```typescript
if (role === 'ADMIN' || role === 'TEACHER')
```

### ✅ Use permissions instead
```typescript
if (hasPermission(role, Permission.VIEW_ALL_SUBMISSIONS))
```

### ❌ Don't check multiple permissions manually
```typescript
if (hasPermission(role, Permission.CREATE_TEST) || hasPermission(role, Permission.EDIT_TEST))
```

### ✅ Use hasAnyPermission
```typescript
if (hasAnyPermission(role, [Permission.CREATE_TEST, Permission.EDIT_TEST]))
```

### ❌ Don't assume roles
```typescript
const isAdmin = role === 'ADMIN';
```

### ✅ Check specific permissions
```typescript
const canManage = hasPermission(role, Permission.MANAGE_USERS);
```

## Need More Help?

See the full documentation: [AUTHORIZATION_SYSTEM.md](./AUTHORIZATION_SYSTEM.md)
