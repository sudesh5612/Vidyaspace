# Multiple Test Attempts - Quick Reference

## 🎯 What Changed?

### Database
- Added `attemptNumber` field to `test_submissions` table
- Changed unique constraint to allow multiple submissions per user/test

### API
- `submissionId` now accepted (optional) in save/submit endpoints
- `startTest` returns attempt information

### Settings
- Tests can now configure multiple attempts behavior via `settings` JSON field

---

## 🚀 Quick Start

### 1. Run Migration
```bash
npm run db:migrate  # ✅ Already completed!
```

### 2. Configure Test for Multiple Attempts
```json
{
  "settings": {
    "allowMultipleAttempts": true,
    "maxAttempts": 3
  }
}
```

### 3. Update Client Code
```typescript
// Store submission ID when starting
const { submission } = await startTest(testId);
localStorage.setItem('submissionId', submission.id);

// Pass submission ID when saving/submitting
await saveAnswer(testId, questionId, answer, submission.id);
await submitTest(testId, answers, submission.id);
```

---

## 📋 Test Settings Reference

```typescript
{
  allowMultipleAttempts: boolean,    // Enable multiple attempts
  maxAttempts: number | null,        // Limit (null = unlimited)
  cooldownPeriod: number | null,     // Minutes between attempts
  keepHighestScore: boolean,         // Grade by best attempt
  showPreviousAttempts: boolean      // Show history to students
}
```

---

## ✅ Backward Compatibility

- ✅ Existing clients work without changes
- ✅ Old submissions get `attemptNumber = 1`
- ✅ `submissionId` parameter is optional
- ✅ Single-attempt tests work as before

---

## 📁 Files Modified

### Core Changes
- `src/db/schema/tests.ts` - Schema update
- `src/types/test-settings.ts` - Settings types (NEW)
- `src/tests/tests.repository.ts` - New query methods
- `src/tests/tests.service.ts` - Refactored logic
- `src/tests/tests.controller.ts` - Accept submissionId

### Migration
- `src/db/migrations/0004_multiple_attempts_support.sql` (NEW)

### Documentation
- `docs/MULTIPLE_ATTEMPTS_IMPLEMENTATION.md` - Full guide
- `docs/API_MULTIPLE_ATTEMPTS.md` - API changes
- `docs/MULTIPLE_ATTEMPTS_QUICK_REFERENCE.md` - This file

---

## 🧪 Testing Commands

```bash
# Run tests
npm test

# Test specific scenarios
npm test -- tests/multiple-attempts.test.ts

# Check TypeScript errors
npm run typecheck
```

---

## 🔧 Troubleshooting

### Issue: "Column already exists" error during migration
**Fix**: Check for partial migrations, drop column and re-run

### Issue: "Submission not found" errors
**Fix**: Ensure client is storing and passing `submissionId` correctly

### Issue: "Max attempts reached" incorrectly
**Fix**: Check test settings, verify `maxAttempts` value

---

## 📞 Need Help?

- **Full Implementation Guide**: [MULTIPLE_ATTEMPTS_IMPLEMENTATION.md](./MULTIPLE_ATTEMPTS_IMPLEMENTATION.md)
- **API Documentation**: [API_MULTIPLE_ATTEMPTS.md](./API_MULTIPLE_ATTEMPTS.md)
- **Code Comments**: See inline documentation in source files

---

**Status**: ✅ Ready for Testing  
**Migration Required**: Yes (run `npm run db:migrate`)  
**Breaking Changes**: None (backward compatible)
