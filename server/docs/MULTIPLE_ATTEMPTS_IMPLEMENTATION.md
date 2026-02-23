# Multiple Test Attempts System - Implementation Guide

## Overview
This document describes the refactoring implemented to support multiple test attempts based on configurable test settings, following industry-standard practices used by platforms like Canvas, Moodle, and ExamSoft.

---

## Key Changes

### 1. **Database Schema Updates**

#### Test Submissions Table
- **Added Field**: `attemptNumber` (integer, NOT NULL, default: 1)
- **Updated Constraint**: Changed from `(userId, testId, organizationId)` to `(userId, testId, organizationId, attemptNumber)`
- This allows multiple submissions per user/test combination while maintaining data integrity

#### Migration File
- Location: `src/db/migrations/0004_narrow_baron_strucker.sql`
- Handles backward compatibility for existing submissions
- Migration is idempotent (safe to run multiple times)
- ✅ Already applied successfully

---

### 2. **Test Settings Structure**

#### New Type Definition
File: `src/types/test-settings.ts`

```typescript
interface TestSettings {
  allowMultipleAttempts?: boolean;      // Enable/disable multiple attempts
  maxAttempts?: number | null;          // Limit attempts (null = unlimited)
  showPreviousAttempts?: boolean;       // Show students their history
  keepHighestScore?: boolean;           // Grade by highest score vs most recent
  cooldownPeriod?: number | null;       // Minutes between attempts
  shuffleQuestions?: boolean;           // Randomize question order
  shuffleOptions?: boolean;             // Randomize MCQ options
}
```

#### Configuration Example
When creating or updating a test, include settings in the `settings` JSON field:

```json
{
  "allowMultipleAttempts": true,
  "maxAttempts": 3,
  "showPreviousAttempts": true,
  "keepHighestScore": true,
  "cooldownPeriod": 30
}
```

---

### 3. **Repository Layer Changes**

#### New Methods Added
File: `src/tests/tests.repository.ts`

1. **`findAllUserSubmissions`** - Get all attempts for a user
2. **`findLatestUserSubmission`** - Get most recent attempt
3. **`findActiveUserSubmission`** - Get IN_PROGRESS submission
4. **`countUserAttempts`** - Count total attempts
5. **`findHighestScoreSubmission`** - Get best scoring attempt

#### Updated Methods
- `createSubmission` - Now accepts `attemptNumber` parameter
- `findSubmissionById` - Already existed, now more critical for tracking specific attempts

---

### 4. **Service Layer Refactoring**

#### startTest Service
File: `src/tests/tests.service.ts`

**New Logic Flow:**
1. ✅ Check if test exists and is accessible
2. ✅ Parse test settings (with defaults)
3. ✅ Validate test timing (scheduled/end times)
4. ✅ Check for existing IN_PROGRESS submission (resume if exists)
5. ✅ Check if multiple attempts are allowed
6. ✅ Validate against maxAttempts limit
7. ✅ Enforce cooldown period if configured
8. ✅ Calculate and assign next attemptNumber
9. ✅ Create new submission record
10. ✅ Return test details with submission info

**Return Value Enhancement:**
```typescript
{
  test: { /* test details */ },
  submission: {
    id: string,
    attemptNumber: number,  // NEW
    status: string,
    startedAt: Date
  },
  message: string,          // NEW: User-friendly status message
  previousAttempts: number  // NEW: Count (if showPreviousAttempts enabled)
}
```

#### saveAnswer Service
**Changes:**
- Added optional `submissionId` parameter
- If `submissionId` provided, uses it directly (validates ownership)
- Otherwise, finds active IN_PROGRESS submission (backward compatible)
- Prevents answer modification on submitted tests

**API Request Example:**
```json
PATCH /tests/:testId/submit
{
  "questionId": "uuid",
  "answer": "answer text",
  "submissionId": "submission-uuid"  // OPTIONAL
}
```

#### submitTest Service
**Changes:**
- Added optional `submissionId` parameter
- Same fallback logic as saveAnswer
- Validates submission belongs to user
- Auto-grades compatible question types
- Updates submission status to SUBMITTED/GRADED

**API Request Example:**
```json
POST /tests/:testId/submit
{
  "answers": [
    { "questionId": "uuid1", "answer": "answer1" },
    { "questionId": "uuid2", "answer": "answer2" }
  ],
  "submissionId": "submission-uuid"  // OPTIONAL
}
```

---

### 5. **Controller Layer Updates**

#### Updated Endpoints
File: `src/tests/tests.controller.ts`

1. **`POST /tests/:id/start`** - No changes needed, returns submissionId in response
2. **`PATCH /tests/:id/submit`** - Now accepts `submissionId` in request body
3. **`POST /tests/:id/submit`** - Now accepts `submissionId` in request body

---

## Client-Side Integration Guide

### Flow for Multiple Attempts

#### 1. Starting a Test
```typescript
// Client calls start endpoint
const response = await fetch('/tests/test-123/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
});

const { submission, message, previousAttempts } = await response.json();

// Store submissionId in state/localStorage
localStorage.setItem('activeSubmissionId', submission.id);
console.log(message); // "Starting attempt 2" or "Resuming existing attempt"
```

#### 2. Saving Answers (Auto-save)
```typescript
// Include submissionId in each save request
const submissionId = localStorage.getItem('activeSubmissionId');

await fetch(`/tests/test-123/submit`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    questionId: 'question-uuid',
    answer: 'student answer',
    submissionId: submissionId  // IMPORTANT: Pass submission ID
  })
});
```

#### 3. Submitting Test
```typescript
const submissionId = localStorage.getItem('activeSubmissionId');

await fetch(`/tests/test-123/submit`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    answers: [
      { questionId: 'q1', answer: 'answer1' },
      { questionId: 'q2', answer: 'answer2' }
    ],
    submissionId: submissionId  // IMPORTANT: Pass submission ID
  })
});

// Clear stored submission after successful submit
localStorage.removeItem('activeSubmissionId');
```

---

## Backward Compatibility

### Legacy Client Support
- If `submissionId` is NOT provided in requests, system automatically finds the active IN_PROGRESS submission
- Existing clients without multiple attempts support continue to work unchanged
- Single-attempt tests (allowMultipleAttempts: false) maintain existing behavior

### Data Migration
- Existing submissions automatically get `attemptNumber = 1`
- No data loss or disruption to existing records

---

## Error Handling

### Common Error Scenarios

1. **Multiple Attempts Not Allowed**
```json
{
  "error": "Test already completed. Multiple attempts are not allowed for this test."
}
```

2. **Max Attempts Reached**
```json
{
  "error": "Maximum number of attempts (3) reached"
}
```

3. **Cooldown Period Active**
```json
{
  "error": "Please wait 25 minute(s) before starting a new attempt"
}
```

4. **Submission Not Found**
```json
{
  "error": "Submission not found"
}
```

5. **Unauthorized Submission Access**
```json
{
  "error": "Unauthorized: Submission does not belong to you"
}
```

---

## Testing Checklist

### Unit Tests
- [ ] Test `startTest` with `allowMultipleAttempts: false`
- [ ] Test `startTest` with `allowMultipleAttempts: true`
- [ ] Test `maxAttempts` enforcement
- [ ] Test `cooldownPeriod` enforcement
- [ ] Test resuming IN_PROGRESS submission
- [ ] Test `saveAnswer` with and without submissionId
- [ ] Test `submitTest` with and without submissionId

### Integration Tests
- [ ] Complete flow: start → save → submit (first attempt)
- [ ] Complete flow: start → save → submit (second attempt)
- [ ] Verify attemptNumber increments correctly
- [ ] Verify previous attempts are preserved
- [ ] Test concurrent attempts prevention

### Edge Cases
- [ ] User tries to start test before scheduled time
- [ ] User tries to start test after end time
- [ ] User has IN_PROGRESS submission and tries to start new one
- [ ] User tries to save answer with wrong submissionId
- [ ] User tries to submit already submitted test

---

## Database Migration Instructions

### 1. Backup Database
```bash
# Backup before migration (important!)
pg_dump your_database > backup_before_multiple_attempts.sql
```

### 2. Run Migration
```bash
# Apply migration
npm run db:migrate
# OR
npx drizzle-kit push:pg
```

### 3. Verify Migration
```sql
-- Check schema
\d test_submissions

-- Should show:
-- - attempt_number column exists
-- - user_test_org_attempt_idx constraint exists
-- - user_test_org_idx constraint does NOT exist

-- Check existing data
SELECT user_id, test_id, attempt_number, status 
FROM test_submissions 
ORDER BY user_id, test_id, attempt_number;
```

---

## Performance Considerations

### Indexed Queries
- New index on `(userId, testId, organizationId, attemptNumber)` ensures fast lookups
- `findActiveUserSubmission` uses indexed columns with status filter

### Query Optimization
- `findAllUserSubmissions` sorted by `attemptNumber DESC` for quick access to latest
- Count queries use database aggregation, not application-level counting

---

## Future Enhancements

### Potential Features
1. **Attempt Comparison View** - Show students side-by-side attempt results
2. **Attempt Analytics** - Track improvement across attempts
3. **Adaptive Difficulty** - Adjust question difficulty based on previous attempts
4. **Partial Credit** - Award points for improvement between attempts
5. **Question Pool Rotation** - Different questions for each attempt

---

## Support & Troubleshooting

### Common Issues

**Issue**: Migration fails with "column already exists"
**Solution**: Check if previous partial migration ran. Drop column and re-run.

**Issue**: Clients receiving "Submission not found" errors
**Solution**: Ensure clients are storing and passing submissionId correctly

**Issue**: Old submissions showing attemptNumber = 0
**Solution**: Re-run data migration portion of SQL script

---

## Contact & Documentation

- **Schema Definition**: `src/db/schema/tests.ts`
- **Type Definitions**: `src/types/test-settings.ts`
- **Service Logic**: `src/tests/tests.service.ts`
- **API Controllers**: `src/tests/tests.controller.ts`
- **Repository**: `src/tests/tests.repository.ts`
- **Migration**: `src/db/migrations/0004_narrow_baron_strucker.sql`

For questions or issues, refer to the codebase comments or create a support ticket.

---

**Last Updated**: January 1, 2026  
**Version**: 1.0.0  
**Status**: ✅ Implementation Complete
