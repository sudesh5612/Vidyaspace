# Security Fix: Question Data Exposure Prevention

## Issue
Test questions were being exposed in API responses before students started the test, allowing them to see questions in advance. This compromised test integrity.

## Solution
Implemented strict question visibility rules across all test-related endpoints.

## Question Visibility Rules

### 1. **getOrganizationTests** (GET `/tests`)
- **Purpose**: List all tests in an organization
- **Question Visibility**: ❌ NO - Questions never included
- **Data Returned**: Test metadata, `questionCount`, course info, submissions
- **Reason**: This is a listing endpoint; detailed questions not needed

### 2. **getTestById** (GET `/tests/:testId`)
- **Purpose**: Get details of a specific test before starting
- **Question Visibility**: ❌ NO - Questions not included
- **Data Returned**: Test metadata, settings, instructions, duration, `questionCount`
- **Reason**: Students should only see test overview, not actual questions until they start

### 3. **startTest** (POST `/tests/:testId/start`)
- **Purpose**: Start a new test attempt or resume existing attempt
- **Question Visibility**: ✅ YES - Questions included WITHOUT correct answers
- **Filtered Fields**: `correctAnswer` removed for students
- **Data Returned**: Test details, questions (text, options, images), submission ID
- **Reason**: Questions revealed when test officially begins

### 4. **getSubmissionDetail** (GET `/submissions/:submissionId` or `/my-submission`)
- **Purpose**: View submission details and answers
- **Question Visibility**: ✅ YES - Questions included with conditional data
- **Conditional Fields** (based on `resultsReleased` flag):
  - **Before Results Released** (Students):
    - ❌ No `correctAnswer`
    - ❌ No `explanation`
    - ❌ No `explanationImages`
    - ❌ No grading details (`isCorrect`, `marksAwarded`, `score`)
  - **After Results Released** (Students):
    - ✅ Full question details with correct answers
    - ✅ Explanations and grading feedback
  - **Admin/Teacher** (Always):
    - ✅ Full access to all fields regardless of release status
- **Reason**: Students can review their answers but can't see correct answers until results are released

## Code Changes

### Modified: `tests.service.ts`

#### 1. Cleaned up `getOrganizationTests`
```typescript
// REMOVED: Unnecessary question fetch query
// REMOVED: questionsByTest grouping logic
// REMOVED: Commented questions lines

// Questions are never returned in this endpoint
// Only questionCount is provided for UI display
```

#### 2. Secured `getTestById`
```typescript
// REMOVED: Question fetch and filtering logic
const testQuestions = await testsRepository.findDetailedTestQuestions(testId);
const filteredQuestions = testQuestions.map((q) => {
  if (!canViewAll) {
    const { correctAnswer, ...rest } = q;
    return rest;
  }
  return q;
});

// REMOVED: questions from return object
return {
  // ... other fields
  // questions: filteredQuestions, // ❌ REMOVED
};
```

#### 3. Verified `startTest` (Already Secure)
```typescript
// ✅ Properly filters correct answers for students
const questionsWithoutAnswers = testQuestions.map(
  ({ correctAnswer, ...rest }) => rest
);

return {
  test: {
    ...test,
    questions: questionsWithoutAnswers, // ✅ Safe to include here
  },
  submission: { ... },
};
```

#### 4. Verified `getSubmissionDetail` (Already Secure)
```typescript
// ✅ Conditional field exposure based on resultsReleased
if (canViewAll || resultsReleased) {
  questionDetails.correctAnswer = row.questionCorrectAnswer;
  questionDetails.explanation = row.questionExplanation;
  questionDetails.explanationImages = row.questionExplanationImages;
}

if (canViewAll || resultsReleased) {
  answerDetails.isCorrect = row.isCorrect;
  answerDetails.marksAwarded = row.marksAwarded;
  answerDetails.score = row.score;
  // ...
}
```

## Security Benefits

1. **Test Integrity**: Students cannot preview questions before starting test
2. **Fair Assessment**: All students see questions only when test begins
3. **Controlled Feedback**: Results and correct answers released on schedule
4. **Role-Based Access**: Admin/Teacher bypass restrictions for grading/review
5. **Clean Architecture**: Removed ~60 lines of unnecessary code

## API Response Examples

### Before Fix (INSECURE)
```json
// GET /tests/:testId
{
  "id": "test-123",
  "title": "Math Quiz",
  "questions": [  // ❌ LEAKED!
    {
      "id": "q1",
      "question": "What is 2+2?",
      "options": ["3", "4", "5", "6"],
      "correctAnswer": "4"  // ❌ EXPOSED!
    }
  ]
}
```

### After Fix (SECURE)
```json
// GET /tests/:testId
{
  "id": "test-123",
  "title": "Math Quiz",
  "questionCount": 10,  // ✅ Only count shown
  // No questions exposed
}

// POST /tests/:testId/start (Student)
{
  "test": {
    "id": "test-123",
    "questions": [  // ✅ Shown when test starts
      {
        "id": "q1",
        "question": "What is 2+2?",
        "options": ["3", "4", "5", "6"]
        // correctAnswer NOT included for students ✅
      }
    ]
  }
}

// GET /submissions/:id (Student, before results released)
{
  "answers": [
    {
      "questionId": "q1",
      "answer": "4",
      "question": {
        "question": "What is 2+2?",
        "options": ["3", "4", "5", "6"]
        // correctAnswer NOT shown ✅
        // isCorrect NOT shown ✅
      }
    }
  ]
}

// GET /submissions/:id (Student, after results released)
{
  "answers": [
    {
      "questionId": "q1",
      "answer": "4",
      "isCorrect": true,  // ✅ Now visible
      "marksAwarded": 2,
      "question": {
        "question": "What is 2+2?",
        "options": ["3", "4", "5", "6"],
        "correctAnswer": "4",  // ✅ Now visible
        "explanation": "2+2 equals 4"  // ✅ Now visible
      }
    }
  ]
}
```

## Testing Checklist

- [ ] Student cannot see questions in test listing (GET `/tests`)
- [ ] Student cannot see questions in test details (GET `/tests/:testId`)
- [ ] Student sees questions when starting test (POST `/tests/:testId/start`)
- [ ] Student does NOT see correct answers when starting test
- [ ] Student can view their submission with questions (without correct answers)
- [ ] Student sees correct answers only after results are released
- [ ] Admin/Teacher sees all fields regardless of release status
- [ ] Question count still displayed in test listings
- [ ] No TypeScript compilation errors

## Date Implemented
2024-01-XX

## Related Files
- [tests.service.ts](../src/tests/tests.service.ts)
- [tests.controller.ts](../src/tests/tests.controller.ts)
- [tests.routes.ts](../src/tests/tests.routes.ts)

## Impact
- **Security**: 🔒 High - Critical data leak fixed
- **Performance**: ⚡ Improved - Removed unnecessary database queries
- **Code Quality**: ✨ Improved - Removed ~60 lines of unused code
- **Breaking Changes**: ⚠️ Yes - Frontend may need updates if it relied on questions in getTestById
