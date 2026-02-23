/**
 * Test Configuration
 * Centralized configuration for test types and categories
 * Add new values here without requiring database migrations
 */

export interface TestTypeConfig {
  value: string;
  label: string;
  description?: string;
  order?: number;
}

export interface TestCategoryConfig {
  value: string;
  label: string;
  description?: string;
  group?: string;
  order?: number;
}

/**
 * Available Test Types
 * Add new types here as needed - no migration required!
 */
export const TEST_TYPES: TestTypeConfig[] = [
  {
    value: 'FULL_LENGTH',
    label: 'Full Length Test',
    description: 'Complete test covering all sections',
    order: 1,
  },
  {
    value: 'SECTION_WISE',
    label: 'Section Wise Test',
    description: 'Test focusing on specific sections',
    order: 2,
  },
  {
    value: 'FULL_LENGTH_COMPREHENSIVE',
    label: 'Full Length Comprehensive',
    description: 'Full test with comprehensive questions',
    order: 3,
  },
  {
    value: 'SECTION_WISE_COMPREHENSIVE',
    label: 'Section Wise Comprehensive',
    description: 'Section-specific with comprehensive questions',
    order: 4,
  },
  {
    value: 'PRACTICE',
    label: 'Practice Test',
    description: 'Practice questions for learning',
    order: 5,
  },
  {
    value: 'MOCK_TEST',
    label: 'Mock Test',
    description: 'Mock exam simulation',
    order: 6,
  },
  {
    value: 'CHAPTER_WISE',
    label: 'Chapter Wise Test',
    description: 'Test based on specific chapters',
    order: 7,
  },
  {
    value: 'TOPIC_WISE',
    label: 'Topic Wise Test',
    description: 'Test focused on specific topics',
    order: 8,
  },
];

/**
 * Available Test Categories
 * Add new categories here as needed - no migration required!
 */
export const TEST_CATEGORIES: TestCategoryConfig[] = [
  // Engineering Exams
  {
    value: 'JEE',
    label: 'JEE',
    description: 'Joint Entrance Examination',
    group: 'Engineering',
    order: 1,
  },
  {
    value: 'JEE_MAIN',
    label: 'JEE Main',
    description: 'JEE Main Examination',
    group: 'Engineering',
    order: 2,
  },
  {
    value: 'JEE_ADVANCED',
    label: 'JEE Advanced',
    description: 'JEE Advanced Examination',
    group: 'Engineering',
    order: 3,
  },
  {
    value: 'GATE',
    label: 'GATE',
    description: 'Graduate Aptitude Test in Engineering',
    group: 'Engineering',
    order: 4,
  },

  // Medical Exams
  {
    value: 'NEET',
    label: 'NEET',
    description: 'National Eligibility cum Entrance Test',
    group: 'Medical',
    order: 10,
  },
  {
    value: 'NEET_UG',
    label: 'NEET UG',
    description: 'NEET Undergraduate',
    group: 'Medical',
    order: 11,
  },
  {
    value: 'NEET_PG',
    label: 'NEET PG',
    description: 'NEET Postgraduate',
    group: 'Medical',
    order: 12,
  },

  // Board Exams
  {
    value: 'STATE_BOARD',
    label: 'State Board',
    description: 'State Board Examinations',
    group: 'Board',
    order: 20,
  },
  {
    value: 'CBSE',
    label: 'CBSE',
    description: 'Central Board of Secondary Education',
    group: 'Board',
    order: 21,
  },
  {
    value: 'ICSE',
    label: 'ICSE',
    description: 'Indian Certificate of Secondary Education',
    group: 'Board',
    order: 22,
  },

  // Banking Exams
  {
    value: 'IBPS',
    label: 'IBPS',
    description: 'Institute of Banking Personnel Selection',
    group: 'Banking',
    order: 30,
  },
  {
    value: 'IBPS_PO',
    label: 'IBPS PO',
    description: 'IBPS Probationary Officer',
    group: 'Banking',
    order: 31,
  },
  {
    value: 'IBPS_CLERK',
    label: 'IBPS Clerk',
    description: 'IBPS Clerical Cadre',
    group: 'Banking',
    order: 32,
  },
  {
    value: 'IBPS_RRB',
    label: 'IBPS RRB',
    description: 'IBPS Regional Rural Banks',
    group: 'Banking',
    order: 33,
  },
  {
    value: 'SBI_PO',
    label: 'SBI PO',
    description: 'State Bank of India Probationary Officer',
    group: 'Banking',
    order: 34,
  },
  {
    value: 'SBI_CLERK',
    label: 'SBI Clerk',
    description: 'State Bank of India Clerk',
    group: 'Banking',
    order: 35,
  },

  // Railway Exams
  {
    value: 'RRB',
    label: 'RRB',
    description: 'Railway Recruitment Board',
    group: 'Railway',
    order: 40,
  },
  {
    value: 'RRB_NTPC',
    label: 'RRB NTPC',
    description: 'RRB Non-Technical Popular Categories',
    group: 'Railway',
    order: 41,
  },
  {
    value: 'RRB_JE',
    label: 'RRB JE',
    description: 'RRB Junior Engineer',
    group: 'Railway',
    order: 42,
  },
  {
    value: 'RRB_GROUP_D',
    label: 'RRB Group D',
    description: 'RRB Group D',
    group: 'Railway',
    order: 43,
  },

  // Government Job Exams
  {
    value: 'SSC',
    label: 'SSC',
    description: 'Staff Selection Commission',
    group: 'Government',
    order: 50,
  },
  {
    value: 'SSC_CGL',
    label: 'SSC CGL',
    description: 'SSC Combined Graduate Level',
    group: 'Government',
    order: 51,
  },
  {
    value: 'SSC_CHSL',
    label: 'SSC CHSL',
    description: 'SSC Combined Higher Secondary Level',
    group: 'Government',
    order: 52,
  },
  {
    value: 'UPSC',
    label: 'UPSC',
    description: 'Union Public Service Commission',
    group: 'Government',
    order: 53,
  },
  {
    value: 'UPSC_IAS',
    label: 'UPSC IAS',
    description: 'UPSC Indian Administrative Service',
    group: 'Government',
    order: 54,
  },

  // Management & Law
  {
    value: 'CAT',
    label: 'CAT',
    description: 'Common Admission Test',
    group: 'Management',
    order: 60,
  },
  {
    value: 'MAT',
    label: 'MAT',
    description: 'Management Aptitude Test',
    group: 'Management',
    order: 61,
  },
  {
    value: 'XAT',
    label: 'XAT',
    description: 'Xavier Aptitude Test',
    group: 'Management',
    order: 62,
  },
  {
    value: 'CLAT',
    label: 'CLAT',
    description: 'Common Law Admission Test',
    group: 'Law',
    order: 70,
  },

  // Others
  {
    value: 'OTHER',
    label: 'Other',
    description: 'Other examinations',
    group: 'Other',
    order: 999,
  },
];

/**
 * Helper functions to work with configuration
 */

export function getTestTypeByValue(value: string): TestTypeConfig | undefined {
  return TEST_TYPES.find(t => t.value === value);
}

export function getTestCategoryByValue(value: string): TestCategoryConfig | undefined {
  return TEST_CATEGORIES.find(c => c.value === value);
}

export function getTestCategoriesByGroup(group: string): TestCategoryConfig[] {
  return TEST_CATEGORIES.filter(c => c.group === group);
}

export function getAllTestCategoryGroups(): string[] {
  return [...new Set(TEST_CATEGORIES.map(c => c.group).filter(Boolean))] as string[];
}

export function getTestTypeLabel(value: string): string {
  const type = getTestTypeByValue(value);
  return type?.label || value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export function getTestCategoryLabel(value: string): string {
  const category = getTestCategoryByValue(value);
  return category?.label || value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Export as API-friendly format
 */
export function getTestTypesForAPI() {
  return TEST_TYPES.sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function getTestCategoriesForAPI() {
  return TEST_CATEGORIES.sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function getTestCategoriesGroupedForAPI() {
  const groups = getAllTestCategoryGroups();
  return groups.map(group => ({
    group,
    categories: getTestCategoriesByGroup(group).sort((a, b) => (a.order || 0) - (b.order || 0)),
  }));
}
