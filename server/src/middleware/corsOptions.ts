/**
 * CORS Configuration
 * Handles Cross-Origin Resource Sharing for frontend-backend communication
 */
import cors from 'cors';
import { config } from '../config/env';
import AppEnvironments from '../constants/AppEnvironments';

const allowedOrigins = config.security.corsOrigins;

export const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Only log in development to avoid log spam
    if (config.nodeEnv === AppEnvironments.Development) {
      console.log('[CORS] Request origin:', origin);
      console.log('[CORS] Allowed origins:', allowedOrigins);
    }
    
    // Allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin) {
      return callback(null, true);
    }
    
    // Check if origin is allowed
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } 
    else {
      console.warn('[CORS] Origin BLOCKED:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-Organization-Id',
    'X-Clerk-Auth-Token',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400, // 24 hours
};
