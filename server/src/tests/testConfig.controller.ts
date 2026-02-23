import { Request, Response } from 'express';
import {
  getTestTypesForAPI,
  getTestCategoriesForAPI,
  getTestCategoriesGroupedForAPI,
} from '../config/testConfig';
import { sendSuccess } from '../utils/apiResponse';

/**
 * Get all available test types
 * This endpoint can be called by the frontend to populate dropdowns
 */
export const getTestTypes = async (req: Request, res: Response): Promise<void> => {
  try {
    const testTypes = getTestTypesForAPI();
    sendSuccess(res, { testTypes }, 'Test types retrieved successfully');
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve test types',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get all available test categories
 * This endpoint can be called by the frontend to populate dropdowns
 */
export const getTestCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const grouped = req.query.grouped === 'true';
    
    if (grouped) {
      const categories = getTestCategoriesGroupedForAPI();
      sendSuccess(res, { categories }, 'Test categories retrieved successfully');
    } else {
      const categories = getTestCategoriesForAPI();
      sendSuccess(res, { categories }, 'Test categories retrieved successfully');
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve test categories',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get all test configuration (types + categories)
 */
export const getTestConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const testTypes = getTestTypesForAPI();
    const testCategories = getTestCategoriesGroupedForAPI();
    
    sendSuccess(
      res,
      {
        testTypes,
        testCategories,
      },
      'Test configuration retrieved successfully'
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve test configuration',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
