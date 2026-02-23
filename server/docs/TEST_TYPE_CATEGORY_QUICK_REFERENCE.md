# Test Type & Category Quick Reference

## 🎯 Flexible Approach - No Migrations Required!

**Test types and categories are now stored as flexible text fields.** You can add new values without database migrations or code changes - just update the configuration file!

## How to Add New Types/Categories

### Option 1: Update Configuration File (Recommended)
Edit `src/config/testConfig.ts` and add your new type or category:

```typescript
export const TEST_CATEGORIES: TestCategoryConfig[] = [
  // ... existing categories
  {
    value: 'NEW_EXAM',
    label: 'New Exam Name',
    description: 'Description of the exam',
    group: 'Engineering',
    order: 100,
  },
];
```

### Option 2: Use Any String Value Directly
You can use any string value in your API calls:

```json
{
  "testType": "MY_CUSTOM_TYPE",
  "categories": ["MY_CUSTOM_CATEGORY"]
}
```

## Common Test Types

| Value | Label | Description |
|-------|-------|-------------|
| `FULL_LENGTH` | Full Length Test | Complete test covering all sections |
| `SECTION_WISE` | Section Wise Test | Test focusing on specific sections |
| `FULL_LENGTH_COMPREHENSIVE` | Full Length Comprehensive Test | Full test with comprehensive questions |
| `SECTION_WISE_COMPREHENSIVE` | Section Wise Comprehensive Test | Section-specific with comprehensive questions |

**Default:** `FULL_LENGTH`
**Note:** Any string value is accepted - these are just common examples!

## Common Test Categories

### Engineering Exams
- `JEE` - Joint Entrance Examination
- `JEE_MAIN` - JEE Main
- `JEE_ADVANCED` - JEE Advanced
- `GATE` - Graduate Aptitude Test in Engineering

### Medical Exams
- `NEET` - National Eligibility cum Entrance Test
- `NEET_UG` - NEET Undergraduate
- `NEET_PG` - NEET Postgraduate

### Board Exams
- `STATE_BOARD` - State Board Examinations
- `CBSE` - Central Board of Secondary Education
- `ICSE` - Indian Certificate of Secondary Education

### Banking Exams
- `IBPS` - Institute of Banking Personnel Selection
- `IBPS_PO` - IBPS Probationary Officer
- `IBPS_CLERK` - IBPS Clerk
- `IBPS_RRB` - IBPS Regional Rural Banks

### Government Job Exams
- `RRB` - Railway Recruitment Board
- `RRB_NTPC` - RRB Non-Technical Popular Categories
- `RRB_JE` - RRB Junior Engineer
- `SSC` - Staff Selection Commission
- `SSC_CGL` - SSC Combined Graduate Level
- `SSC_CHSL` - SSC Combined Higher Secondary Level
- `UPSC` - Union Public Service Commission

### Other Exams
- `CAT` - Common Admission Test
- `CLAT` - Common Law Admission Test
- `OTHER` - Other Examinations

**Note:** Any string values are accepted - these are just common examples!

## New Config Endpoints

### Get Available Test Types
```bash
GET /api/tests/config/types
```

**Response:**
```json
{
  "success": true,
  "data": {
    "testTypes": [
      {
        "value": "FULL_LENGTH",
        "label": "Full Length Test",
        "description": "Complete test covering all sections",
        "order": 1
      }
      // ... more types
    ]
  }
}
```

### Get Available Test Categories
```bash
GET /api/tests/config/categories
```

**Response (Flat):**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "value": "JEE",
        "label": "JEE",
        "description": "Joint Entrance Examination",
        "group": "Engineering",
        "order": 1
      }
      // ... more categories
    ]
  }
}
``` - Any strings accepted:**
```json
{
  "testType": "FULL_LENGTH",
  "categories": ["JEE", "GATE"]
}
```

✅ **Also Valid - Custom values:**
```json
{
  "testType": "MY_CUSTOM_TYPE",
  "categories": ["NEW_EXAM_2024", "CUSTOM_CATEGORY"]
}
```

❌ **Invalid - Wrong data types:**
```json
{
  "testType": 123,              // Error: Must be string
  "categories": "SINGLE_STRING" // Error: Must be array
}
```

## Benefits of Flexible Approach

✅ **No Migrations**: Add new types/categories without database changes
✅ **No Deployments**: Update config file only
✅ **Dynamic**: Support user-requested categories immediately
✅ **Backward Compatible**: All existing data works unchanged
✅ **Scalable**: Handle unlimited types and categories   },
      {
        "group": "Medical",
        "categories": [...]
      }
      // ... more groups
    ]
  }
}
```

### Get All Config
```bash
GET /api/tests/config
```
**Default:** `[]` (empty array)

## API Quick Examples

### Create Test
```bash
POST /api/tests
Content-Type: application/json

{
  "title": "JEE Main Mock Test",
  "testType": "FULL_LENGTH",
  "categories": ["JEE", "JEE_MAIN"],
  "duration": 180,
  "totalMarks": 300,
  "passingMarks": 90
}
```

### Update Test
```bash
PUT /api/tests/:id
Content-Type: application/json

{
  "testType": "SECTION_WISE",
  "categories": ["NEET", "NEET_UG"]
}
```

### Filter Tests

**By Type:**
```bash
GET /api/tests?testType=FULL_LENGTH
```

**By Categories:**
```bash
GET /api/tests?categories=JEE,NEET
```

**Combined:**
```bash
GET /api/tests?testType=SECTION_WISE&categories=JEE_MAIN&isLive=true
```

## Validation Rules

✅ **Valid:**
```json
{
  "testType": "FULL_LENGTH",
  getTestTypeLabel,
  getTestCategoryLabel,
  COMMON_TEST_TYPES,
  COMMON_TEST_CATEGORIES,
} from '@/types/test-types';

// Or use config for more details
import {
  getTestTypesForAPI,
  getTestCategoriesForAPI,
  getTestCategoriesGroupedForAPI,
} from '@/config/testConfig';

// Get labels (works for any string, with smart fallback)
const label = getTestTypeLabel('FULL_LENGTH'); // "Full Length Test"
const customLabel = getTestTypeLabel('MY_TYPE'); // "My Type" (auto-formatted)
```

## Database Schema

```sql
-- Flexible text fields - no enum constraints!
test_type VARCHAR(100) DEFAULT 'FULL_LENGTH' NOT NULL
categories JSONBtest-types';

// Validate
if (isValidTestType(type)) { /* ... */ }
if (areValidTestCategories(cats)) { /* ... */ }

// Display labels
const label = TEST_TYPE_LABELS['FULL_LENGTH']; // "Full Length Test"
const catLabel = TEST_CATEGORY_LABELS['JEE_MAIN']; // "JEE Main"
``` to convert from enums to flexible text
npm run db:migrate

# Or specific file
psql -d db_name -f src/db/migrations/0010_flexible_test_types_categories.sql
```

## Adding New Values - Step by Step

### Method 1: Using Configuration File (Recommended)

1. **Open config file**: `src/config/testConfig.ts`

2. **Add your new category**:
```typescript
{
  value: 'CUET',
  label: 'CUET',
  description: 'Common University Entrance Test',
  group: 'University',
  order: 80,
},
```

3. **Save file** - That's it! No migration needed.

4. **Use immediately**:
```bash
POST /api/tests
{
  "title": "CUET Practice Test",
  "categories": ["CUET"]
}
```

### Method 2: Direct API Usage (No Config Update)

Just use the value directly in your API calls:
```bash
POST /api/tests
{
  "title": "New Exam Test",
  "testType": "PRELIMINARY",
  "categories": ["NEW_EXAM_2024", "SCHOLARSHIP_TEST"]
}
```

The system accepts any string values!Column definitions
test_type test_type DEFAULT 'FULL_LENGTH' NOT NULL
categories jsonb DEFAULT '[]'::jsonb NOT NULL

-- Indexes
CREATE INDEX idx_tests_test_type ON tests(test_type);
CREATE INDEX idx_tests_categories ON tests USING GIN(categories);
```

## Migration

```bash
# Run migration
npm run db:migrate

# Or specific file
psql -d db_name -f src/db/migrations/0009_add_test_type_and_categories.sql
```

## Common Use Cases

### 1. JEE Full Length Test
```json
{
  "testType": "FULL_LENGTH",
  "categories": ["JEE", "JEE_MAIN"]
}
```

### 2. NEET Biology Section Test
```json
{
  "testType": "SECTION_WISE",
  "categories": ["NEET", "NEET_UG"]
}
```

### 3. Multi-Board Test
```json
{
  "testType": "FULL_LENGTH",
  "categories": ["CBSE", "STATE_BOARD", "ICSE"]
}
```

### 4. Banking Exam Test
```json
{
  "testType": "SECTION_WISE",
  "categories": ["IBPS", "IBPS_PO"]
}
```

### 5. Search by Engineering Exams
```
GET /api/tests?categories=JEE,GATE&testType=FULL_LENGTH
```

## Tips

💡 **Multiple Categories**: A test can have multiple categories to appear in different exam searches

💡 **Tags Still Available**: Use tags for additional metadata like "difficult", "revision", "important"

💡 **Filtering**: Category filter uses OR logic (test matches if it has ANY of the specified categories)

💡 **Defaults**: Both fields are optional and have sensible defaults

💡 **Future-proof**: Easy to add new categories as more exams are added

## File Locations

- **Schema:** `src/db/schema/tests.ts`
- **Enums:** `src/db/schema/enums.ts`
- **Types:** `src/types/test-types.ts`
- **Service:** `src/tests/tests.service.ts`
- **Controller:** `src/tests/tests.controller.ts`
- **Repository:** `src/tests/tests.repository.ts`
- **Migration:** `src/db/migrations/0009_add_test_type_and_categories.sql`
- **Docs:** `docs/TEST_TYPE_CATEGORY_IMPLEMENTATION.md`
