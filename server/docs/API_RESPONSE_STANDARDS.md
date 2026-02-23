# API Response Standardization Guide

## Overview

This API uses a standardized response format across all endpoints to ensure consistency and predictability for client applications.

## Response Structure

All API responses follow this structure:

```typescript
{
  "success": boolean,           // Indicates if the request was successful
  "message"?: string,           // Optional human-readable message
  "data"?: any,                 // Response payload (only on success)
  "error"?: {                   // Error details (only on failure)
    "code": string,            // Machine-readable error code
    "message": string,         // Human-readable error message
    "details"?: any            // Additional error details (dev mode only)
  },
  "meta": {                     // Response metadata
    "timestamp": string,       // ISO 8601 timestamp
    "path"?: string,           // Request path
    "pagination"?: {           // Pagination info (for list endpoints)
      "page": number,
      "limit": number,
      "total": number,
      "totalPages": number,
      "hasMore": boolean
    }
  }
}
```

## Success Responses

### Standard Success (200)
```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "id": "123",
    "name": "John Doe",
    "email": "john@example.com"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### Created (201)
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "123",
    "name": "John Doe"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### Success with Pagination
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [
    { "id": "1", "name": "User 1" },
    { "id": "2", "name": "User 2" }
  ],
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 50,
      "totalPages": 5,
      "hasMore": true
    }
  }
}
```

## Error Responses

### Bad Request (400)
```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid input data"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z",
    "path": "/api/users"
  }
}
```

### Unauthorized (401)
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z",
    "path": "/api/users/profile"
  }
}
```

### Forbidden (403)
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You don't have permission to access this resource"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### Not Found (404)
```json
{
  "success": false,
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User not found"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### Internal Server Error (500)
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### Development Mode Error (with stack trace)
```json
{
  "success": false,
  "error": {
    "code": "DATABASE_ERROR",
    "message": "Failed to connect to database",
    "details": {
      "message": "Connection timeout",
      "stack": "Error: Connection timeout\n    at ..."
    }
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z",
    "path": "/api/users"
  }
}
```

## Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | Invalid request data |
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Authentication required |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `USER_NOT_FOUND` | 404 | Specific user not found |
| `PROFILE_NOT_FOUND` | 404 | User profile not found |
| `ROUTE_NOT_FOUND` | 404 | API route not found |
| `INTERNAL_ERROR` | 500 | General server error |
| `DATABASE_ERROR` | 500 | Database operation failed |
| `FETCH_USER_ERROR` | 500 | Failed to fetch user |
| `CREATE_USER_ERROR` | 500 | Failed to create user |
| `UPDATE_USER_ERROR` | 500 | Failed to update user |
| `DELETE_USER_ERROR` | 500 | Failed to delete user |
| `FETCH_TESTS_ERROR` | 500 | Failed to fetch tests |

## Using Response Helpers in Controllers

### Import the helpers
```typescript
import {
  sendSuccess,
  sendCreated,
  sendError,
  sendNotFound,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden,
  sendInternalError,
  sendSuccessWithPagination,
} from '../utils/apiResponse';
```

### Success Response
```typescript
export const getUser = async (req: Request, res: Response): Promise<void> => {
  const user = await userService.getUser(req.params.id);
  sendSuccess(res, user, 'User retrieved successfully');
};
```

### Created Response
```typescript
export const createUser = async (req: Request, res: Response): Promise<void> => {
  const user = await userService.createUser(req.body);
  sendCreated(res, user, 'User created successfully');
};
```

### Not Found Response
```typescript
export const getUser = async (req: Request, res: Response): Promise<void> => {
  const user = await userService.getUser(req.params.id);
  if (!user) {
    sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
    return;
  }
  sendSuccess(res, user);
};
```

### Bad Request Response
```typescript
export const updateUser = async (req: Request, res: Response): Promise<void> => {
  if (!req.body.email) {
    sendBadRequest(res, 'Email is required', 'EMAIL_REQUIRED');
    return;
  }
  // ... continue processing
};
```

### Internal Error Response
```typescript
export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const users = await userService.getUsers();
    sendSuccess(res, users);
  } catch (error) {
    logger.error('Error fetching users', { error });
    sendInternalError(res, 'Failed to fetch users', 'FETCH_USERS_ERROR');
  }
};
```

### Paginated Response
```typescript
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  
  const users = await userService.getAllUsers(page, limit);
  
  sendSuccessWithPagination(
    res,
    users,
    {
      page,
      limit,
      total: users.length,
    },
    'Users retrieved successfully'
  );
};
```

## Benefits

1. **Consistency**: All endpoints return the same structure
2. **Predictability**: Clients know exactly what to expect
3. **Error Handling**: Standardized error codes and messages
4. **Metadata**: Timestamps and pagination included automatically
5. **Debugging**: Stack traces in development mode
6. **Logging**: Automatic logging with context
7. **Type Safety**: TypeScript interfaces for type checking
8. **Maintainability**: Centralized response logic

## Migration Guide

When updating existing controllers:

1. Import response helpers
2. Replace manual `res.json()` with helper functions
3. Replace manual status codes with appropriate helper
4. Add error logging where missing
5. Use standardized error codes
6. Test all endpoints to ensure compatibility

## Example: Before and After

### Before
```typescript
export const getUser = async (req: Request, res: Response) => {
  try {
    const user = await userService.getUser(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching user' 
    });
  }
};
```

### After
```typescript
export const getUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await userService.getUser(req.params.id);
    
    if (!user) {
      sendNotFound(res, 'User not found', 'USER_NOT_FOUND');
      return;
    }
    
    sendSuccess(res, user, 'User retrieved successfully');
  } catch (error) {
    logger.error('Error fetching user', { error, userId: req.params.id });
    sendInternalError(res, 'Failed to fetch user', 'FETCH_USER_ERROR');
  }
};
```
