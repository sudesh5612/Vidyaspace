/**
 * Test Type and Category Type Definitions
 * Flexible string-based types that can be extended without code changes
 */

// Test Types - Common values (can be extended dynamically)
export const COMMON_TEST_TYPES = [
  'FULL_LENGTH',
  'SECTION_WISE',
  'FULL_LENGTH_COMPREHENSIVE',
  'SECTION_WISE_COMPREHENSIVE',
  'PRACTICE',
  'MOCK_TEST',
  'CHAPTER_WISE',
  'TOPIC_WISE',
] as const;

// Test Categories - Common values (can be extended dynamically)
export const COMMON_TEST_CATEGORIES = [
  'JEE',
  'JEE_MAIN',
  'JEE_ADVANCED',
  'NEET',
  'NEET_UG',
  'NEET_PG',
  'STATE_BOARD',
  'CBSE',
  'ICSE',
  'RRB',
  'RRB_NTPC',
  'RRB_JE',
  'IBPS',
  'IBPS_PO',
  'IBPS_CLERK',
  'IBPS_RRB',
  'SSC',
  'SSC_CGL',
  'SSC_CHSL',
  'UPSC',
  'GATE',
  'CAT',
  'CLAT',
  'OTHER',
] as const;

// Allow any string for flexibility
export type TestType = string;
export type TestCategory = string;

// Validation helpers (optional - suggest but don't enforce)
export function isCommonTestType(type: string): boolean {
  return COMMON_TEST_TYPES.includes(type as any);
}

export function isCommonTestCategory(category: string): boolean {
  return COMMON_TEST_CATEGORIES.includes(category as any);
}

export function areValidTestCategories(categories: string[]): boolean {
  // Always return true - accept any string values
  return Array.isArray(categories) && categories.every(cat => typeof cat === 'string');
}

export function isValidTestType(type: string): boolean {
  // Always return true - accept any string value
  return typeof type === 'string' && type.length > 0;
}

// User-friendly labels for common test types (can be extended)
export const TEST_TYPE_LABELS: Record<string, string> = {
  FULL_LENGTH: 'Full Length Test',
  SECTION_WISE: 'Section Wise Test',
  FULL_LENGTH_COMPREHENSIVE: 'Full Length Comprehensive Test',
  SECTION_WISE_COMPREHENSIVE: 'Section Wise Comprehensive Test',
  PRACTICE: 'Practice Test',
  MOCK_TEST: 'Mock Test',
  CHAPTER_WISE: 'Chapter Wise Test',
  TOPIC_WISE: 'Topic Wise Test',
};

// User-friendly labels for common test categories (can be extended)
export const TEST_CATEGORY_LABELS: Record<string, string> = {
  JEE: 'JEE',
  JEE_MAIN: 'JEE Main',
  JEE_ADVANCED: 'JEE Advanced',
  NEET: 'NEET',
  NEET_UG: 'NEET UG',
  NEET_PG: 'NEET PG',
  STATE_BOARD: 'State Board',
  CBSE: 'CBSE',
  ICSE: 'ICSE',
  RRB: 'RRB',
  RRB_NTPC: 'RRB NTPC',
  RRB_JE: 'RRB JE',
  IBPS: 'IBPS',
  IBPS_PO: 'IBPS PO',
  IBPS_CLERK: 'IBPS Clerk',
  IBPS_RRB: 'IBPS RRB',
  SSC: 'SSC',
  SSC_CGL: 'SSC CGL',
  SSC_CHSL: 'SSC CHSL',
  UPSC: 'UPSC',
  GATE: 'GATE',
  CAT: 'CAT',
  CLAT: 'CLAT',
  OTHER: 'Other',
};

// Helper to get label with fallback
export function getTestTypeLabel(type: string): string {
  return TEST_TYPE_LABELS[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export function getTestCategoryLabel(category: string): string {
  return TEST_CATEGORY_LABELS[category] || category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}
