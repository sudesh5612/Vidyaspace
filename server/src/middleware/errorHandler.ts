import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';
import { ApiResponse } from '../utils/apiResponse';

// Custom error interface
interface ApiError extends Error {
  statusCode?: number;
  isOperational?: boolean;
  code?: string;
}

// Error handling middleware
export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational || false;
  const errorCode = err.code || 'INTERNAL_ERROR';

  // Log error with context
  logger.error('Error occurred', {
    message: err.message,
    statusCode,
    errorCode,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    stack: err.stack,
    isOperational,
    timestamp: new Date().toISOString(),
  });

  // Build standardized error response
  const response: ApiResponse = {
    success: false,
    error: {
      code: errorCode,
      message: isOperational ? err.message : 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? {
        message: err.message,
        stack: err.stack,
      } : undefined,
    },
    meta: {
      timestamp: new Date().toISOString(),
      path: req.path,
    },
  };

  res.status(statusCode).json(response);
};

// Not found middleware
export const notFound = (req: Request, res: Response) => {
  logger.warn('Route not found', {
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    timestamp: new Date().toISOString(),
  });

  const response: ApiResponse = {
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.originalUrl} not found`,
    },
    meta: {
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
    },
  };

  res.status(404).json(response);
};
