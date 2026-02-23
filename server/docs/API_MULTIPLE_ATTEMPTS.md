# API Changes for Multiple Test Attempts

## Summary of Changes
This document outlines the API changes needed to support multiple test attempts.

---

## Modified Endpoints

### 1. POST `/tests/:id/start`
**Start or resume a test**

#### Request
```http
POST /tests/test-uuid-123/start
Authorization: Bearer <token>
X-Active-Organization: org-uuid
```

#### Response (Enhanced)
```json
{
  "success": true,
  "data": {
    "test": {
      "id": "test-uuid-123",
      "title": "Final Exam",
      "duration": 3600,
      "questions": [...],
      // ... other test details
    },
    "submission": {
      "id": "submission-uuid-456",      // ← CLIENT MUST STORE THIS
      "attemptNumber": 2,                // NEW: Which attempt this is
      "status": "IN_PROGRESS",
      "startedAt": "2026-01-01T10:00:00Z"
    },
    "message": "Starting attempt 2",     // NEW: User-friendly message
    "previousAttempts": 1                // NEW: Count of previous attempts
  }
}
```

#### Error Responses
```json
// Multiple attempts not allowed
{
  "success": false,
  "error": "Test already completed. Multiple attempts are not allowed for this test.",
  "code": "TEST_ALREADY_COMPLETED"
}

// Max attempts reached
{
  "success": false,
  "error": "Maximum number of attempts (3) reached",
  "code": "MAX_ATTEMPTS_REACHED"
}

// Cooldown period
{
  "success": false,
  "error": "Please wait 25 minute(s) before starting a new attempt",
  "code": "COOLDOWN_ACTIVE"
}
```

---

### 2. PATCH `/tests/:id/submit`
**Save/auto-save an answer during test**

#### Request (Updated)
```http
PATCH /tests/test-uuid-123/submit
Authorization: Bearer <token>
X-Active-Organization: org-uuid
Content-Type: application/json

{
  "questionId": "question-uuid-789",
  "answer": "The answer is 42",
  "submissionId": "submission-uuid-456"  // ← NEW: OPTIONAL but RECOMMENDED
}
```

**Backward Compatibility**: If `submissionId` is omitted, the system will find the active IN_PROGRESS submission automatically. However, passing it explicitly is more reliable.

#### Response
```json
{
  "success": true,
  "data": {
    "answer": {
      "id": "answer-uuid",
      "questionId": "question-uuid-789",
      "answer": "The answer is 42",
      "updatedAt": "2026-01-01T10:15:00Z"
    }
  },
  "message": "Answer saved successfully"
}
```

#### Error Responses
```json
// No submission found
{
  "success": false,
  "error": "No active test submission found. Please start the test first.",
  "code": "SUBMISSION_NOT_FOUND"
}

// Unauthorized submission
{
  "success": false,
  "error": "Unauthorized: Submission does not belong to you",
  "code": "UNAUTHORIZED_SUBMISSION"
}

// Already submitted
{
  "success": false,
  "error": "Cannot modify answers for a submitted test",
  "code": "TEST_ALREADY_SUBMITTED"
}
```

---

### 3. POST `/tests/:id/submit`
**Submit final test answers**

#### Request (Updated)
```http
POST /tests/test-uuid-123/submit
Authorization: Bearer <token>
X-Active-Organization: org-uuid
Content-Type: application/json

{
  "answers": [
    { "questionId": "q1", "answer": "Answer 1" },
    { "questionId": "q2", "answer": "Answer 2" },
    { "questionId": "q3", "answer": "Answer 3" }
  ],
  "submissionId": "submission-uuid-456"  // ← NEW: OPTIONAL but RECOMMENDED
}
```

**Backward Compatibility**: Same as PATCH endpoint - `submissionId` is optional but recommended.

#### Response
```json
{
  "success": true,
  "data": {
    "submission": {
      "id": "submission-uuid-456",
      "status": "SUBMITTED",
      "score": 85.5,
      "totalMarks": 100,
      "submittedAt": "2026-01-01T11:00:00Z",
      "gradedAt": "2026-01-01T11:00:00Z"  // If auto-graded
    },
    "gradedAnswers": [
      {
        "questionId": "q1",
        "isCorrect": true,
        "marksAwarded": 10
      }
    ],
    "allAutoGraded": true,
    "autoGradedCount": 10,
    "manualGradingRequired": 0
  },
  "message": "Test submitted successfully"
}
```

---

## Client Implementation Guide

### React/Vue/Angular Example

```typescript
// 1. Start Test - Store submissionId
async function startTest(testId: string) {
  const response = await api.post(`/tests/${testId}/start`);
  const { submission, message, previousAttempts } = response.data;
  
  // CRITICAL: Store submission ID in state/localStorage
  sessionStorage.setItem(`submission_${testId}`, submission.id);
  
  // Show user-friendly message
  if (previousAttempts > 0) {
    showNotification(message); // "Starting attempt 2"
  }
  
  return submission;
}

// 2. Auto-save Answers - Pass submissionId
async function saveAnswer(testId: string, questionId: string, answer: string) {
  const submissionId = sessionStorage.getItem(`submission_${testId}`);
  
  await api.patch(`/tests/${testId}/submit`, {
    questionId,
    answer,
    submissionId  // Include in every save
  });
}

// 3. Submit Test - Pass submissionId
async function submitTest(testId: string, answers: any[]) {
  const submissionId = sessionStorage.getItem(`submission_${testId}`);
  
  const response = await api.post(`/tests/${testId}/submit`, {
    answers,
    submissionId  // Include in final submit
  });
  
  // Clear stored submission after successful submit
  sessionStorage.removeItem(`submission_${testId}`);
  
  return response.data;
}

// 4. Handle Multiple Attempts UI
function TestAttemptBanner({ previousAttempts, attemptNumber }) {
  if (attemptNumber > 1) {
    return (
      <div className="alert alert-info">
        This is attempt {attemptNumber} of {maxAttempts || '∞'}
        {previousAttempts > 0 && (
          <span> (Previous attempts: {previousAttempts})</span>
        )}
      </div>
    );
  }
  return null;
}
```

---

## Test Configuration Example

### When Creating/Updating a Test

```json
POST /tests
{
  "title": "Midterm Exam",
  "duration": 3600,
  "totalMarks": 100,
  "settings": {
    "allowMultipleAttempts": true,
    "maxAttempts": 3,
    "showPreviousAttempts": true,
    "keepHighestScore": true,
    "cooldownPeriod": 30,
    "shuffleQuestions": false,
    "shuffleOptions": false
  },
  // ... other fields
}
```

### Settings Field Descriptions

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `allowMultipleAttempts` | boolean | false | Enable multiple attempts |
| `maxAttempts` | number\|null | null | Max attempts (null = unlimited) |
| `showPreviousAttempts` | boolean | true | Show students their history |
| `keepHighestScore` | boolean | false | Grade by highest vs most recent |
| `cooldownPeriod` | number\|null | null | Minutes between attempts |
| `shuffleQuestions` | boolean | false | Randomize question order |
| `shuffleOptions` | boolean | false | Randomize MCQ options |

---

## Migration Path for Existing Clients

### Phase 1: No Code Changes (Backward Compatible)
- Existing clients continue to work without changes
- System automatically finds active submissions
- Single-attempt tests work as before

### Phase 2: Add submissionId Tracking
```typescript
// Minimal change - just store and pass submissionId
const { submission } = await startTest(testId);
localStorage.setItem('activeSubmission', submission.id);

// Pass it in save/submit
await saveAnswer(testId, questionId, answer, submission.id);
await submitTest(testId, answers, submission.id);
```

### Phase 3: Full Multiple Attempts Support
```typescript
// Add UI for multiple attempts
- Show attempt counter
- Display previous attempt results
- Handle max attempts errors
- Show cooldown timer
```

---

## Testing Scenarios

### Test Case 1: Single Attempt (Legacy Behavior)
```javascript
// Test settings: allowMultipleAttempts = false
1. POST /tests/:id/start  → Success (attempt 1)
2. POST /tests/:id/submit → Success
3. POST /tests/:id/start  → Error: "Test already completed"
```

### Test Case 2: Multiple Attempts (3 max)
```javascript
// Test settings: allowMultipleAttempts = true, maxAttempts = 3
1. POST /tests/:id/start  → Success (attempt 1)
2. POST /tests/:id/submit → Success
3. POST /tests/:id/start  → Success (attempt 2)
4. POST /tests/:id/submit → Success
5. POST /tests/:id/start  → Success (attempt 3)
6. POST /tests/:id/submit → Success
7. POST /tests/:id/start  → Error: "Maximum number of attempts (3) reached"
```

### Test Case 3: Cooldown Period (30 minutes)
```javascript
// Test settings: allowMultipleAttempts = true, cooldownPeriod = 30
1. POST /tests/:id/start  → Success (attempt 1)
2. POST /tests/:id/submit → Success at 10:00 AM
3. POST /tests/:id/start  → Error: "Please wait 25 minute(s)" (at 10:05 AM)
4. Wait until 10:30 AM
5. POST /tests/:id/start  → Success (attempt 2)
```

### Test Case 4: Resume IN_PROGRESS Attempt
```javascript
1. POST /tests/:id/start  → Success (creates submission-1)
2. User closes browser without submitting
3. POST /tests/:id/start  → Success (resumes submission-1)
   Response includes: message: "Resuming existing attempt"
```

---

## Breaking Changes

### None! 🎉
This implementation is fully backward compatible:
- Existing clients work without changes
- Old submissions automatically get `attemptNumber = 1`
- `submissionId` parameter is optional
- Tests with `allowMultipleAttempts = false` behave exactly as before

---

## Performance Impact

### Database Changes
- New index on `(userId, testId, organizationId, attemptNumber)` improves query speed
- Additional column adds ~4 bytes per submission (negligible)

### API Response Times
- `startTest`: +5-10ms (additional validation logic)
- `saveAnswer`: No change
- `submitTest`: No change

---

## Security Considerations

### Validation Checks
✅ Submission ownership verified  
✅ Attempt limits enforced  
✅ Cooldown periods enforced  
✅ Time window validation (scheduled/end times)  
✅ Test access permissions checked  

### Potential Issues
⚠️ **Race Condition**: User rapidly clicking "Start Test" could create duplicate attempts
   - **Mitigation**: Use database unique constraint + client-side debouncing

⚠️ **Session Hijacking**: If submissionId is stolen, attacker could submit answers
   - **Mitigation**: Already protected by authentication + userId validation

---

## Monitoring & Logging

### Key Metrics to Track
- Average attempts per test
- Tests with multiple attempts enabled (%)
- Max attempts reached (%)
- Cooldown violations (%)
- Resume vs new attempt ratio

### Log Examples
```
[INFO] User user-123 starting attempt 2/3 for test test-456
[INFO] User user-123 resumed existing attempt 1 for test test-456
[WARN] User user-123 max attempts reached for test test-456
[WARN] User user-123 cooldown violation for test test-456 (15 min remaining)
```

---

**Last Updated**: January 1, 2026  
**API Version**: 2.0.0  
**Backward Compatible**: ✅ Yes
