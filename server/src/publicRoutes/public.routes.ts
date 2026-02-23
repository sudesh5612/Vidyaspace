/**
 * Health Check Routes
 * Simple health check endpoint for monitoring
 */
import { Router, Request, Response } from 'express';
import { pool } from '../config/database';
import { sendSuccess } from '../utils/apiResponse';
import { s3Client, BUCKET_NAME } from '../config/s3';
import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { config } from '../config/env';

const router = Router();

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', async (req: Request, res: Response) => {
  const healthCheck = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      api: 'running',
      database: 'unknown',
      storage: 'unknown',
      livekit: 'unknown',
    },
    errors: {} as Record<string, string>,
    version: '2.0.0',
  };

  // Check database connection
  try {
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Database timeout')), 5000)
    );
    
    const queryPromise = pool.query('SELECT 1 as result');
    
    await Promise.race([queryPromise, timeoutPromise]);
    
    healthCheck.services.database = 'connected';
  } catch (error) {
    healthCheck.status = 'degraded';
    healthCheck.services.database = 'error';
    healthCheck.errors.database = error instanceof Error ? error.message : 'Unknown error';
  }

  // Check DigitalOcean Spaces storage connection
  try {
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Storage timeout')), 5000)
    );
    
    const headBucketCommand = new HeadBucketCommand({ Bucket: BUCKET_NAME });
    const storagePromise = s3Client.send(headBucketCommand);
    
    await Promise.race([storagePromise, timeoutPromise]);
    
    healthCheck.services.storage = 'connected';
  } catch (error: any) {
    healthCheck.status = 'degraded';
    healthCheck.services.storage = 'error';
    healthCheck.errors.storage = error?.message || 'Unknown error';
    
    // Add more details for debugging
    if (error?.$metadata) {
      healthCheck.errors.storageDetails = `HTTP ${error.$metadata.httpStatusCode}: ${error.name}`;
    }
  }

  // Check LiveKit cloud connection
  try {
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('LiveKit timeout')), 5000)
    );
    
    // Check if LiveKit URL is accessible by making a simple fetch
    const livekitPromise = fetch(config.livekit.url.replace('wss://', 'https://'), {
      method: 'HEAD',
      signal: AbortSignal.timeout(5000),
    });
    
    const response = await Promise.race([livekitPromise, timeoutPromise]);
    
    if (response && (response.status === 200 || response.status === 404 || response.status === 405)) {
      healthCheck.services.livekit = 'connected';
    } else {
      healthCheck.services.livekit = 'error';
      healthCheck.status = 'degraded';
      healthCheck.errors.livekit = `HTTP ${response?.status || 'unknown'}`;
    }
  } catch (error) {
    healthCheck.status = 'degraded';
    healthCheck.services.livekit = 'error';
    healthCheck.errors.livekit = error instanceof Error ? error.message : 'Unknown error';
  }

  // Clean up empty errors object
  if (Object.keys(healthCheck.errors).length === 0) {
    delete (healthCheck as any).errors;
  }

  // Send response
  if (healthCheck.status === 'healthy') {
    sendSuccess(res, healthCheck, 'Service is healthy');
  } else {
    sendSuccess(res, healthCheck, 'Service is degraded');
  }
});

/**
 * GET /api/config-check
 * Debug endpoint to check storage configuration (dev only)
 */
router.get('/config-check', async (req: Request, res: Response) => {
  if (config.nodeEnv === 'production') {
    return res.status(403).json({ message: 'Not available in production' });
  }

  const storageConfig = {
    endpoint: config.storage.endpoint || '(not set)',
    region: config.storage.region || '(not set)',
    bucket: config.storage.bucket || '(not set)',
    hasAccessKey: !!config.storage.accessKeyId,
    hasSecretKey: !!config.storage.secretAccessKey,
    accessKeyLength: config.storage.accessKeyId?.length || 0,
    secretKeyLength: config.storage.secretAccessKey?.length || 0,
  };

  res.json({
    success: true,
    storage: storageConfig,
    envVarsPresent: {
      DO_SPACES_ENDPOINT: !!process.env.DO_SPACES_ENDPOINT,
      DO_SPACES_REGION: !!process.env.DO_SPACES_REGION,
      DO_SPACES_KEY: !!process.env.DO_SPACES_KEY,
      DO_SPACES_SECRET: !!process.env.DO_SPACES_SECRET,
      DO_SPACES_BUCKET: !!process.env.DO_SPACES_BUCKET,
    },
  });
});

export default router;


