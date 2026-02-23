import { Request, Response } from 'express';
import { questionsService } from './question.service';
import {
  sendSuccess,
  sendCreated,
  sendBadRequest,
  sendNotFound,
  sendInternalError,
} from '../utils/apiResponse';
import logger from '../config/logger';

export const questionsController = {
  /**
   * Create a new question for a test
   * Requires: Admin/Teacher permissions, valid test in organization
   */
  createQuestion: async (req: Request, res: Response) => {
    try {
      const user = req.user;
      const activeOrganization = (req as any).activeOrganization;

      if (!user || !activeOrganization) {
        sendBadRequest(res, 'User or organization not found', 'INVALID_REQUEST');
        return;
      }

      const { testId, question, type, options, correctAnswer, marks, position, images, explanation, explanationImages } = req.body;

      // Validate required fields
      if (!testId || !question || !type) {
        sendBadRequest(res, 'Missing required fields: testId, question, type', 'MISSING_FIELDS');
        return;
      }

      const newQuestion = await questionsService.createQuestion(
        user.id,
        activeOrganization.id,
        {
          testId,
          question,
          type,
          options,
          correctAnswer,
          marks,
          position,
          images,
          explanation,
          explanationImages,
        }
      );

      logger.info('[Questions] Question created successfully', {
        questionId: newQuestion.id,
        testId,
        userId: user.id,
        organizationId: activeOrganization.id,
      });

      sendCreated(res, { question: newQuestion }, 'Question created successfully');
    } catch (error) {
      logger.error('[Questions] Error creating question', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });

      if (error instanceof Error) {
        if (error.message.includes('Access denied') || error.message.includes('not found')) {
          sendBadRequest(res, error.message, 'ACCESS_DENIED');
          return;
        }
      }

      sendInternalError(res, 'Failed to create question', 'CREATE_QUESTION_ERROR');
    }
  },

  /**
   * Get a single question by ID
   * Validates test access and organization membership
   */
  getQuestion: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const activeOrganization = (req as any).activeOrganization;

      if (!user || !activeOrganization) {
        sendBadRequest(res, 'User or organization not found', 'INVALID_REQUEST');
        return;
      }

      const question = await questionsService.getQuestion(
        user.id,
        activeOrganization.id,
        id
      );

      if (!question) {
        sendNotFound(res, 'Question not found or access denied', 'QUESTION_NOT_FOUND');
        return;
      }

      sendSuccess(res, { question }, 'Question retrieved successfully');
    } catch (error) {
      logger.error('[Questions] Error fetching question', {
        error: error instanceof Error ? error.message : 'Unknown error',
        questionId: req.params.id,
      });

      if (error instanceof Error && error.message.includes('Access denied')) {
        sendBadRequest(res, error.message, 'ACCESS_DENIED');
        return;
      }

      sendInternalError(res, 'Failed to fetch question', 'FETCH_QUESTION_ERROR');
    }
  },

  /**
   * List all questions for a test
   * Validates test access and organization membership
   */
  listQuestions: async (req: Request, res: Response) => {
    try {
      const { testId } = req.params;
      const user = req.user;
      const activeOrganization = (req as any).activeOrganization;

      if (!user || !activeOrganization) {
        sendBadRequest(res, 'User or organization not found', 'INVALID_REQUEST');
        return;
      }

      const questions = await questionsService.listQuestions(
        user.id,
        activeOrganization.id,
        testId
      );

      sendSuccess(res, { questions, count: questions.length }, 'Questions retrieved successfully');
    } catch (error) {
      logger.error('[Questions] Error listing questions', {
        error: error instanceof Error ? error.message : 'Unknown error',
        testId: req.params.testId,
      });

      if (error instanceof Error && error.message.includes('Access denied')) {
        sendBadRequest(res, error.message, 'ACCESS_DENIED');
        return;
      }

      sendInternalError(res, 'Failed to fetch questions', 'FETCH_QUESTIONS_ERROR');
    }
  },

  /**
   * Update a question
   * Requires: Admin/Teacher permissions, valid test in organization
   */
  updateQuestion: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const activeOrganization = (req as any).activeOrganization;

      if (!user || !activeOrganization) {
        sendBadRequest(res, 'User or organization not found', 'INVALID_REQUEST');
        return;
      }

      const updatedQuestion = await questionsService.updateQuestion(
        user.id,
        activeOrganization.id,
        id,
        req.body
      );

      if (!updatedQuestion) {
        sendNotFound(res, 'Question not found or access denied', 'QUESTION_NOT_FOUND');
        return;
      }

      logger.info('[Questions] Question updated successfully', {
        questionId: id,
        userId: user.id,
        organizationId: activeOrganization.id,
      });

      sendSuccess(res, { question: updatedQuestion }, 'Question updated successfully');
    } catch (error) {
      logger.error('[Questions] Error updating question', {
        error: error instanceof Error ? error.message : 'Unknown error',
        questionId: req.params.id,
      });

      if (error instanceof Error && error.message.includes('Access denied')) {
        sendBadRequest(res, error.message, 'ACCESS_DENIED');
        return;
      }

      sendInternalError(res, 'Failed to update question', 'UPDATE_QUESTION_ERROR');
    }
  },

  /**
   * Delete a question
   * Requires: Admin/Teacher permissions, valid test in organization
   */
  deleteQuestion: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const user = req.user;
      const activeOrganization = (req as any).activeOrganization;

      if (!user || !activeOrganization) {
        sendBadRequest(res, 'User or organization not found', 'INVALID_REQUEST');
        return;
      }

      await questionsService.deleteQuestion(
        user.id,
        activeOrganization.id,
        id
      );

      logger.info('[Questions] Question deleted successfully', {
        questionId: id,
        userId: user.id,
        organizationId: activeOrganization.id,
      });

      sendSuccess(res, { questionId: id }, 'Question deleted successfully');
    } catch (error) {
      logger.error('[Questions] Error deleting question', {
        error: error instanceof Error ? error.message : 'Unknown error',
        questionId: req.params.id,
      });

      if (error instanceof Error && error.message.includes('Access denied')) {
        sendBadRequest(res, error.message, 'ACCESS_DENIED');
        return;
      }

      sendInternalError(res, 'Failed to delete question', 'DELETE_QUESTION_ERROR');
    }
  },
};
