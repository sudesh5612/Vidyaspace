import { Response } from 'express';

/**
 * Standard API Response Interface
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code?: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    path?: string;
    [key: string]: any;
  };
}

/**
 * Pagination metadata interface
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total?: number;
  totalPages?: number;
  hasMore?: boolean;
}

/**
 * Success response helper
 */
export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200,
  meta?: Record<string, any>
): void => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };

  res.status(statusCode).json(response);
};

/**
 * Success response with pagination
 */
export const sendSuccessWithPagination = <T>(
  res: Response,
  data: T,
  pagination: PaginationMeta,
  message?: string,
  statusCode: number = 200
): void => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      pagination,
    },
  };

  res.status(statusCode).json(response);
};

/**
 * Error response helper
 */
export const sendError = (
  res: Response,
  message: string,
  statusCode: number = 500,
  errorCode?: string,
  details?: any
): void => {
  const response: ApiResponse = {
    success: false,
    error: {
      code: errorCode,
      message,
      details,
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  };

  res.status(statusCode).json(response);
};

/**
 * Created response helper
 */
export const sendCreated = <T>(
  res: Response,
  data: T,
  message: string = 'Resource created successfully'
): void => {
  sendSuccess(res, data, message, 201);
};

/**
 * No content response helper
 */
export const sendNoContent = (res: Response): void => {
  res.status(204).send();
};

/**
 * Not found response helper
 */
export const sendNotFound = (
  res: Response,
  message: string = 'Resource not found',
  errorCode: string = 'NOT_FOUND'
): void => {
  sendError(res, message, 404, errorCode);
};

/**
 * Bad request response helper
 */
export const sendBadRequest = (
  res: Response,
  message: string = 'Bad request',
  errorCode: string = 'BAD_REQUEST',
  details?: any
): void => {
  sendError(res, message, 400, errorCode, details);
};

/**
 * Unauthorized response helper
 */
export const sendUnauthorized = (
  res: Response,
  message: string = 'Unauthorized',
  errorCode: string = 'UNAUTHORIZED'
): void => {
  sendError(res, message, 401, errorCode);
};

/**
 * Forbidden response helper
 */
export const sendForbidden = (
  res: Response,
  message: string = 'Forbidden',
  errorCode: string = 'FORBIDDEN'
): void => {
  sendError(res, message, 403, errorCode);
};

/**
 * Internal server error response helper
 */
export const sendInternalError = (
  res: Response,
  message: string = 'Internal server error',
  errorCode: string = 'INTERNAL_ERROR',
  details?: any
): void => {
  sendError(res, message, 500, errorCode, details);
};
