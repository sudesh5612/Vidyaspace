# Test Type and Category Implementation

## Overview
This document describes the implementation of **Test Type** and **Test Categories** fields added to the test management system.

## Architecture Decision

### Why Keep Categories Separate from Tags?

After careful analysis, we decided to keep **categories** as a separate field from **tags** for the following reasons:

1. **Domain Specificity**: Categories represent standardized exam types (JEE, NEET, etc.) with specific domain meaning
2. **Data Integrity**: Using enums ensures only valid exam categories can be assigned
3. **Query Performance**: Dedicated indexed column enables faster filtered queries
4. **Search Optimization**: Dedicated field makes future search engine implementation cleaner
5. **Flexibility**: Tags remain available for user-defined, flexible metadata
6. **Multi-category Support**: Tests can be tagged for multiple exam categories simultaneously

## Schema Changes

### New Enums

#### Test Type Enum
Defines the structure/format of the test:
- `FULL_LENGTH` - Complete test covering all sections
- `SECTION_WISE` - Test focusing on specific sections
- `FULL_LENGTH_COMPREHENSIVE` - Full test with comprehensive questions
- `SECTION_WISE_COMPREHENSIVE` - Section-specific test with comprehensive questions

#### Test Category Enum
Standardized exam categories:
- **Engineering**: `JEE`, `JEE_MAIN`, `JEE_ADVANCED`, `GATE`
- **Medical**: `NEET`, `NEET_UG`, `NEET_PG`
- **Board Exams**: `STATE_BOARD`, `CBSE`, `ICSE`
- **Banking**: `IBPS`, `IBPS_PO`, `IBPS_CLERK`, `IBPS_RRB`
- **Government Jobs**: `RRB`, `RRB_NTPC`, `RRB_JE`, `SSC`, `SSC_CGL`, `SSC_CHSL`, `UPSC`
- **Other**: `CAT`, `CLAT`, `OTHER`

### Database Schema Updates

**New columns in `tests` table:**

```sql
-- Test type (enum, single value)
test_type test_type DEFAULT 'FULL_LENGTH' NOT NULL

-- Categories (jsonb array, multiple values)
categories jsonb DEFAULT '[]'::jsonb NOT NULL
```

**Indexes added:**
- `idx_tests_test_type` - B-tree index on test_type
- `idx_tests_categories` - GIN index on categories (optimized for array queries)

## API Changes

### Creating a Test

**Endpoint:** `POST /api/tests`

**New Request Body Fields:**
```json
{
  "title": "JEE Main Mock Test 2024",
  "description": "Full length mock test for JEE Main",
  "testType": "FULL_LENGTH",
  "categories": ["JEE", "JEE_MAIN"],
  "duration": 180,
  "totalMarks": 300,
  "passingMarks": 90,
  // ... other existing fields
}
```

### Updating a Test

**Endpoint:** `PUT /api/tests/:id` or `PATCH /api/tests/:id`

**New Request Body Fields:**
```json
{
  "testType": "SECTION_WISE",
  "categories": ["NEET", "NEET_UG"],
  // ... other fields to update
}
```

### Filtering Tests

**Endpoint:** `GET /api/tests`

**New Query Parameters:**

1. **Filter by Test Type:**
   ```
   GET /api/tests?testType=FULL_LENGTH
   ```

2. **Filter by Categories (comma-separated):**
   ```
   GET /api/tests?categories=JEE,NEET
   ```
   *Returns tests that have at least one of the specified categories*

3. **Combined Filters:**
   ```
   GET /api/tests?testType=SECTION_WISE&categories=JEE_MAIN&search=mock
   ```

### Response Format

Tests now include the new fields in responses:

```json
{
  "id": "test-uuid",
  "title": "JEE Main Mock Test",
  "testType": "FULL_LENGTH",
  "categories": ["JEE", "JEE_MAIN"],
  "tags": ["difficult", "revision"],
  // ... other fields
}
```

## Validation

### Test Type Validation
- **Required:** No (defaults to `FULL_LENGTH`)
- **Type:** String (enum)
- **Valid Values:** `FULL_LENGTH`, `SECTION_WISE`, `FULL_LENGTH_COMPREHENSIVE`, `SECTION_WISE_COMPREHENSIVE`
- **Error Code:** `INVALID_TEST_TYPE`

### Categories Validation
- **Required:** No (defaults to empty array `[]`)
- **Type:** Array of strings
- **Valid Values:** Any combination of valid test category enum values
- **Error Code:** `INVALID_CATEGORIES`

## Type Safety

### TypeScript Types

New types available in `src/types/test-types.ts`:

```typescript
import { TestType, TestCategory } from '@/types/test-types';

// Validation helpers
isValidTestType(type: string): boolean
isValidTestCategory(category: string): boolean
areValidTestCategories(categories: string[]): boolean

// User-friendly labels
TEST_TYPE_LABELS: Record<TestType, string>
TEST_CATEGORY_LABELS: Record<TestCategory, string>
```

## Migration

**Migration File:** `0009_add_test_type_and_categories.sql`

**Steps:**
1. Creates `test_type` and `test_category` enums
2. Adds `test_type` column with default value `FULL_LENGTH`
3. Adds `categories` column as jsonb array with default `[]`
4. Creates performance indexes
5. Adds column comments for documentation

**Running the Migration:**
```bash
# Using Drizzle
npm run db:migrate

# Or manually
psql -d your_database -f src/db/migrations/0009_add_test_type_and_categories.sql
```

## Usage Examples

### Create a Full Length JEE Test
```javascript
const test = await testsService.createTest(userId, orgId, {
  title: "JEE Main 2024 Mock Test",
  testType: "FULL_LENGTH",
  categories: ["JEE", "JEE_MAIN"],
  duration: 180,
  totalMarks: 300,
  passingMarks: 90,
  // ... other fields
});
```

### Create a Section-wise NEET Test
```javascript
const test = await testsService.createTest(userId, orgId, {
  title: "NEET Biology Section Test",
  testType: "SECTION_WISE",
  categories: ["NEET", "NEET_UG"],
  duration: 60,
  totalMarks: 100,
  passingMarks: 40,
  // ... other fields
});
```

### Filter Tests for JEE or GATE
```javascript
const tests = await testsService.getOrganizationTests(
  userId, 
  orgId,
  {
    categories: ["JEE", "GATE"],
    testType: "FULL_LENGTH"
  }
);
```

### Update Test Categories
```javascript
const updated = await testsService.updateTest(userId, testId, orgId, {
  categories: ["JEE", "JEE_ADVANCED", "STATE_BOARD"]
});
```

## Benefits

### For Users
1. **Better Organization**: Tests are properly categorized by exam type
2. **Improved Filtering**: Find relevant tests quickly
3. **Multi-exam Support**: A single test can be tagged for multiple exams
4. **Clear Structure**: Test type indicates the format (full/section-wise)

### For System
1. **Optimized Queries**: Indexed columns enable fast filtering
2. **Type Safety**: Enums prevent invalid data
3. **Future-proof**: Easy to add new categories as needed
4. **Search Ready**: Structured data enables better search implementation

### For Search Engine (Future)
1. **Structured Metadata**: Clean, indexed fields for search
2. **Faceted Search**: Enable filtering by category and type
3. **Relevance Ranking**: Use categories for relevance scoring
4. **Tag Independence**: Tags remain for additional context

## Future Enhancements

1. **Category Hierarchy**: Add parent-child relationships (e.g., JEE → JEE_MAIN)
2. **Dynamic Categories**: Allow organizations to define custom categories
3. **Category Metadata**: Add additional info like syllabus, difficulty level
4. **Analytics**: Track test performance by category and type
5. **Recommendations**: Suggest tests based on user's exam preferences

## Backward Compatibility

- **Existing Tests**: Will have default `testType = 'FULL_LENGTH'` and empty `categories = []`
- **API Compatibility**: All existing endpoints work unchanged
- **Optional Fields**: New fields are optional in all operations
- **Tags Preserved**: Existing tags remain unchanged and functional

## Testing

### Manual Testing Checklist
- [ ] Create test with testType and categories
- [ ] Create test without testType (should default to FULL_LENGTH)
- [ ] Create test without categories (should default to [])
- [ ] Update test with new testType
- [ ] Update test with new categories
- [ ] Filter tests by testType
- [ ] Filter tests by single category
- [ ] Filter tests by multiple categories
- [ ] Validate invalid testType returns error
- [ ] Validate invalid categories returns error
- [ ] Verify existing tests work correctly

## Support

For questions or issues related to test types and categories:
1. Check this documentation
2. Review `src/types/test-types.ts` for valid values
3. Check migration file for database schema details
4. Review implementation in `src/tests/` directory
