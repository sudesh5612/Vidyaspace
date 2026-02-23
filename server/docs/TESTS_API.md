# Tests API Documentation

## Overview

Complete CRUD operations and test-taking functionality for the tests module following the standardized API response pattern.

## Authentication

All test endpoints require authentication via Clerk. The user must be synced with the database and have an active organization.

## Endpoints

### 1. Get All Tests

**GET** `/api/tests`

Retrieves all tests for the user's active organization with role-based filtering.

**Response:**
```json
{
  "success": true,
  "message": "Tests retrieved successfully",
  "data": {
    "tests": [
      {
        "id": "test-id",
        "title": "Math Test",
        "description": "Test description",
        "duration": 60,
        "totalMarks": 100,
        "passingMarks": 40,
        "isLive": true,
        "scheduledAt": "2025-12-10T10:00:00Z",
        "endTime": "2025-12-10T11:00:00Z",
        "questions": [...],
        "submissions": [...],
        "_count": {
          "questions": 20,
          "submissions": 15
        }
      }
    ],
    "activeOrganization": {
      "id": "org-id",
      "name": "School Name",
      "slug": "school-slug"
    },
    "userRole": "STUDENT",
    "canViewAll": false
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### 2. Get Test by ID

**GET** `/api/tests/:id`

Retrieves detailed information about a specific test.

**Parameters:**
- `id` (path) - Test ID

**Response:**
```json
{
  "success": true,
  "message": "Test retrieved successfully",
  "data": {
    "test": {
      "id": "test-id",
      "title": "Math Test",
      "description": "Test description",
      "questions": [
        {
          "id": "question-id",
          "question": "What is 2+2?",
          "type": "MULTIPLE_CHOICE",
          "options": ["2", "3", "4", "5"],
          "marks": 5,
          "position": 1
        }
      ],
      "submissions": [...],
      "organizationTest": {
        "id": "org-test-id",
        "scheduledAt": "2025-12-10T10:00:00Z",
        "endTime": "2025-12-10T11:00:00Z",
        "isActive": true
      },
      "course": {
        "id": "course-id",
        "title": "Mathematics",
        "description": "Math course"
      },
      "userRole": "STUDENT"
    },
    "organization": {
      "id": "org-id",
      "name": "School Name",
      "slug": "school-slug"
    }
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Note:** Students don't see `correctAnswer` field in questions.

### 3. Start Test

**POST** `/api/tests/:id/start`

Creates or resumes a test submission for the current user.

**Parameters:**
- `id` (path) - Test ID

**Response:**
```json
{
  "success": true,
  "message": "Test started successfully",
  "data": {
    "test": {
      "id": "test-id",
      "title": "Math Test",
      "description": "Test description",
      "duration": 60,
      "totalMarks": 100,
      "questions": [...],
      "scheduledAt": "2025-12-10T10:00:00Z",
      "endTime": "2025-12-10T11:00:00Z"
    },
    "submission": {
      "id": "submission-id",
      "status": "IN_PROGRESS",
      "startedAt": "2025-12-10T10:05:00Z"
    }
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400 TEST_UNAVAILABLE` - Test not started yet, has ended, or already completed
- `404 TEST_NOT_FOUND` - Test not found or access denied

### 4. Save Answer (Auto-save)

**PATCH** `/api/tests/:id/submit`

Saves or updates an answer for a specific question during the test.

**Parameters:**
- `id` (path) - Test ID

**Request Body:**
```json
{
  "questionId": "question-id",
  "answer": "4"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Answer saved successfully",
  "data": {
    "answer": {
      "id": "answer-id",
      "questionId": "question-id",
      "answer": "4",
      "updatedAt": "2025-12-10T10:15:00Z"
    }
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400 MISSING_FIELDS` - Question ID or answer missing
- `404 SUBMISSION_NOT_FOUND` - No active test submission found
- `400 TEST_ALREADY_SUBMITTED` - Cannot modify submitted test

### 5. Submit Test

**POST** `/api/tests/:id/submit`

Submits final answers and grades the test.

**Parameters:**
- `id` (path) - Test ID

**Request Body:**
```json
{
  "answers": [
    {
      "questionId": "question-1",
      "answer": "4"
    },
    {
      "questionId": "question-2",
      "answer": "True"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Test submitted successfully",
  "data": {
    "submission": {
      "id": "submission-id",
      "status": "SUBMITTED",
      "score": 85,
      "totalMarks": 100,
      "submittedAt": "2025-12-10T10:55:00Z"
    },
    "gradedAnswers": [
      {
        "questionId": "question-1",
        "isCorrect": true,
        "marksAwarded": 5,
        "isGraded": true
      },
      {
        "questionId": "question-2",
        "isCorrect": false,
        "marksAwarded": 0,
        "isGraded": true
      }
    ]
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Notes:**
- Multiple choice and true/false questions are auto-graded
- Subjective questions require manual grading
- Test status changes to `SUBMITTED`

### 6. Get Test Result

**GET** `/api/tests/:id/result`

Retrieves the user's test submission result.

**Parameters:**
- `id` (path) - Test ID

**Response:**
```json
{
  "success": true,
  "message": "Test result retrieved successfully",
  "data": {
    "submission": {
      "id": "submission-id",
      "testId": "test-id",
      "score": 85,
      "totalMarks": 100,
      "status": "SUBMITTED",
      "submittedAt": "2025-12-10T10:55:00Z",
      "startedAt": "2025-12-10T10:05:00Z",
      "gradedAt": null,
      "test": {
        "id": "test-id",
        "title": "Math Test",
        "description": "Test description",
        "passingMarks": 40,
        "questions": [...]
      },
      "answers": [
        {
          "id": "answer-id",
          "questionId": "question-1",
          "answer": "4",
          "isCorrect": true,
          "marksAwarded": 5,
          "isGraded": true
        }
      ]
    }
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

### 7. Update Test (Admin/Teacher)

**PUT** `/api/tests/:id`

Updates test details. Only admins and teachers can update tests.

**Parameters:**
- `id` (path) - Test ID

**Request Body:**
```json
{
  "title": "Updated Math Test",
  "description": "Updated description",
  "instructions": "Read carefully",
  "duration": 90,
  "totalMarks": 120,
  "passingMarks": 50,
  "isLive": true,
  "scheduledAt": "2025-12-15T10:00:00Z",
  "endTime": "2025-12-15T11:30:00Z"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Test updated successfully",
  "data": {
    "test": {
      "id": "test-id",
      "title": "Updated Math Test",
      "description": "Updated description",
      "duration": 90,
      "totalMarks": 120,
      "updatedAt": "2025-12-07T10:30:00Z"
    }
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400 ACCESS_DENIED` - Only admins and teachers can edit tests

### 8. Delete Test (Admin/Teacher)

**DELETE** `/api/tests/:id`

Soft deletes a test (marks as inactive). Only admins and teachers can delete tests.

**Parameters:**
- `id` (path) - Test ID

**Response:**
```json
{
  "success": true,
  "message": "Test deleted successfully",
  "data": {
    "testId": "test-id"
  },
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400 ACCESS_DENIED` - Only admins and teachers can delete tests

### 9. Create Test (Admin/Teacher)

**POST** `/api/tests`

Creates a new test. Only admins and teachers can create tests.

**Request Body:**
```json
{
  "title": "New Math Test",
  "description": "Test description",
  "instructions": "Read carefully",
  "duration": 60,
  "totalMarks": 100,
  "passingMarks": 40,
  "isLive": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Create test - Not yet implemented",
  "data": {...},
  "meta": {
    "timestamp": "2025-12-07T10:30:00.000Z"
  }
}
```

**Status:** Placeholder - Implementation needed

## User Roles

### Student
- Can view tests in their organization
- Can start, take, and submit tests
- Can view their own submissions and results
- Cannot see correct answers during test
- Cannot edit or delete tests

### Teacher
- All student permissions
- Can view all submissions for tests
- Can create, update, and delete tests
- Can see correct answers

### Admin
- All teacher permissions
- Full access to all test operations

## Test Statuses

- `IN_PROGRESS` - Test is currently being taken
- `SUBMITTED` - Test has been submitted, awaiting grading (for subjective)
- `GRADED` - Test has been fully graded

## Question Types

- `MULTIPLE_CHOICE` - Auto-graded
- `TRUE_FALSE` - Auto-graded
- `SHORT_ANSWER` - Manual grading required
- `LONG_ANSWER` - Manual grading required

## Test Workflow

1. **Student starts test** → `POST /api/tests/:id/start`
2. **Student answers questions** → `PATCH /api/tests/:id/submit` (auto-save)
3. **Student submits test** → `POST /api/tests/:id/submit`
4. **Student views result** → `GET /api/tests/:id/result`

## Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `USER_NOT_FOUND` | 400 | User not found in database |
| `NO_ACTIVE_ORGANIZATION` | 400 | No active organization selected |
| `TEST_NOT_FOUND` | 404 | Test not found or access denied |
| `TEST_UNAVAILABLE` | 400 | Test not available (not started/ended/completed) |
| `ACCESS_DENIED` | 400 | Insufficient permissions |
| `MISSING_FIELDS` | 400 | Required fields missing |
| `SUBMISSION_NOT_FOUND` | 404 | No active submission found |
| `TEST_ALREADY_SUBMITTED` | 400 | Test already submitted |
| `RESULT_NOT_FOUND` | 404 | Result not found |
| `FETCH_TESTS_ERROR` | 500 | Failed to fetch tests |
| `START_TEST_ERROR` | 500 | Failed to start test |
| `SUBMIT_TEST_ERROR` | 500 | Failed to submit test |

## Architecture

```
Routes (tests.routes.ts)
   ↓
Controller (tests.controller.ts)
   ↓
Service (tests.service.ts)
   ↓
Repository (tests.repository.ts)
   ↓
Database
```

## Middleware Chain

1. **requireAuth()** - Clerk authentication
2. **syncUserWithOrg** - Sync user with DB and get active organization
3. **Route Handler** - Execute controller logic
