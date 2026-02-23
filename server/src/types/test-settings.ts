/**
 * Test Settings Type Definitions
 * Defines the structure for test configuration settings
 */

export interface TestSettings {
  /**
   * Allow students to take the test multiple times
   */
  allowMultipleAttempts?: boolean;

  /**
   * Maximum number of attempts allowed (null = unlimited)
   * Only applies if allowMultipleAttempts is true
   */
  maxAttempts?: number | null;

  /**
   * Show students their previous attempt results
   */
  showPreviousAttempts?: boolean;

  /**
   * When grading, use the highest score from all attempts
   * If false, uses the last/most recent attempt
   */
  keepHighestScore?: boolean;

  /**
   * Require students to wait before starting a new attempt
   * Duration in minutes
   */
  cooldownPeriod?: number | null;

  /**
   * Shuffle questions for each attempt
   */
  shuffleQuestions?: boolean;

  /**
   * Shuffle answer options for MCQs on each attempt
   */
  shuffleOptions?: boolean;

  // Add other existing settings as needed
  [key: string]: any;
}

export const DEFAULT_TEST_SETTINGS: TestSettings = {
  allowMultipleAttempts: false,
  maxAttempts: null,
  showPreviousAttempts: true,
  keepHighestScore: false,
  cooldownPeriod: null,
  shuffleQuestions: false,
  shuffleOptions: false,
};
