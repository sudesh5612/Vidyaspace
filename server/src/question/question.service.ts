import { questionsRepository } from './question.repository';
import { testsRepository } from '../tests/tests.repository';
import { hasPermission, Permission } from '../utils/permissions';

enum OrganizationRole {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
}

type OrganizationRoleType = 'ADMIN' | 'TEACHER' | 'STUDENT';

/**
 * Recalculates and updates the test's total marks based on sum of all question marks
 */
const recalculateTestMarks = async (testId: string) => {
  // Get all questions for the test
  const questions = await questionsRepository.listByTest(testId);
  
  // Calculate total marks
  const totalMarks = questions.reduce((sum, question) => sum + (question.marks || 0), 0);
  
  // Update the test with new total marks
  await testsRepository.updateTest(testId, { totalMarks });
  
  return totalMarks;
};

/**
 * Validates that a test exists, belongs to the organization, and is active
 * Throws error if validation fails
 */
const validateTestAccess = async (
  testId: string,
  organizationId: string,
  errorContext: string
) => {
  // Check if test exists and belongs to organization
  const organizationTest = await testsRepository.findOrganizationTest(
    testId,
    organizationId
  );

  if (!organizationTest) {
    throw new Error(
      `${errorContext}: Test not found or does not belong to your organization`
    );
  }

  // Check if test is active (not deleted)
  if (!organizationTest.isActive) {
    throw new Error(`${errorContext}: Test has been deleted`);
  }

  return organizationTest;
};

/**
 * Validates that user has permission to modify tests
 * Throws error if validation fails
 */
const validateModifyPermission = async (
  userId: string,
  organizationId: string,
  action: string
) => {
  // Get user's role in organization
  const membership = await testsRepository.findUserOrgMembership(
    userId,
    organizationId
  );
  const userRole =
    (membership?.role as OrganizationRoleType) || OrganizationRole.STUDENT;

  // Check if user has permission to perform the action
  let hasRequiredPermission = false;
  switch (action) {
    case 'create':
      hasRequiredPermission = hasPermission(userRole, Permission.CREATE_TEST);
      break;
    case 'edit':
    case 'update':
      hasRequiredPermission = hasPermission(userRole, Permission.EDIT_TEST);
      break;
    case 'delete':
      hasRequiredPermission = hasPermission(userRole, Permission.DELETE_TEST);
      break;
    default:
      hasRequiredPermission = false;
  }

  if (!hasRequiredPermission) {
    throw new Error(
      `Access denied: Only admins and teachers can ${action} questions`
    );
  }

  return { userRole, membership };
};

export const questionsService = {
  /**
   * Create a new question
   * Validates: test exists, belongs to org, is active, user has permission
   */
  createQuestion: async (
    userId: string,
    organizationId: string,
    data: {
      testId: string;
      question: string;
      type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
      options?: string[] | null;
      correctAnswer?: string | null;
      marks?: number;
      position?: number;
      images?: string[];
      explanation?: string | null;
      explanationImages?: string[];
    }
  ) => {
    // Validate user has permission to create questions
    await validateModifyPermission(userId, organizationId, 'create');

    // Validate test exists and is accessible
    await validateTestAccess(
      data.testId,
      organizationId,
      'Cannot create question'
    );

    // Create the question
    const newQuestion = await questionsRepository.createQuestion(data);
    
    // Recalculate test total marks
    await recalculateTestMarks(data.testId);
    
    return newQuestion;
  },

  /**
   * Get a single question
   * Validates: question exists, test belongs to org, test is active
   */
  getQuestion: async (
    userId: string,
    organizationId: string,
    questionId: string
  ) => {
    // Get the question
    const question = await questionsRepository.getQuestionById(questionId);

    if (!question) {
      return null;
    }

    // Validate test access
    await validateTestAccess(
      question.testId,
      organizationId,
      'Cannot access question'
    );

    return question;
  },

  /**
   * List all questions for a test
   * Validates: test exists, belongs to org, is active
   */
  listQuestions: async (
    userId: string,
    organizationId: string,
    testId: string
  ) => {
    // Validate test access
    await validateTestAccess(
      testId,
      organizationId,
      'Cannot list questions'
    );

    // Get questions
    return await questionsRepository.listByTest(testId);
  },

  /**
   * Update a question
   * Validates: question exists, test belongs to org, test is active, user has permission
   */
  updateQuestion: async (
    userId: string,
    organizationId: string,
    questionId: string,
    data: Partial<{
      question: string;
      type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
      options: string[] | null;
      correctAnswer: string | null;
      marks: number;
      position: number;
      images: string[];
      explanation: string | null;
      explanationImages: string[];
    }>
  ) => {
    // Get the question first to check which test it belongs to
    const existingQuestion = await questionsRepository.getQuestionById(questionId);

    if (!existingQuestion) {
      return null;
    }

    // Validate user has permission to update questions
    await validateModifyPermission(userId, organizationId, 'update');

    // Validate test access
    await validateTestAccess(
      existingQuestion.testId,
      organizationId,
      'Cannot update question'
    );

    // Update the question
    const updatedQuestion = await questionsRepository.updateQuestion(questionId, data);
    
    // Recalculate test total marks (only if marks field was potentially changed)
    await recalculateTestMarks(existingQuestion.testId);
    
    return updatedQuestion;
  },

  /**
   * Delete a question
   * Validates: question exists, test belongs to org, test is active, user has permission
   */
  deleteQuestion: async (
    userId: string,
    organizationId: string,
    questionId: string
  ) => {
    // Get the question first to check which test it belongs to
    const existingQuestion = await questionsRepository.getQuestionById(questionId);

    if (!existingQuestion) {
      throw new Error('Question not found');
    }

    // Validate user has permission to delete questions
    await validateModifyPermission(userId, organizationId, 'delete');

    // Validate test access
    await validateTestAccess(
      existingQuestion.testId,
      organizationId,
      'Cannot delete question'
    );

    // Delete the question
    const deletedQuestion = await questionsRepository.deleteQuestion(questionId);
    
    // Recalculate test total marks
    await recalculateTestMarks(existingQuestion.testId);
    
    return deletedQuestion;
  },
};
