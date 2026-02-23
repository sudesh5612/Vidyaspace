/**
 * DigitalOcean Spaces S3 Client Configuration
 * Spaces is S3-compatible, so we use AWS SDK
 */
import { S3Client } from '@aws-sdk/client-s3';
import { config } from './env';

// Initialize S3 client for DigitalOcean Spaces
export const s3Client = new S3Client({
  endpoint: config.storage.endpoint, // Should be: https://region.digitaloceanspaces.com
  region: config.storage.region,
  credentials: {
    accessKeyId: config.storage.accessKeyId,
    secretAccessKey: config.storage.secretAccessKey,
  },
  forcePathStyle: false, // DigitalOcean Spaces uses virtual-hosted-style URLs
  // Add these options to handle SSL/TLS properly
  tls: true,
});

// Export bucket name for convenience
export const BUCKET_NAME = config.storage.bucket;

// Export public URL base
// For DigitalOcean Spaces, construct the proper URL format
export const PUBLIC_URL_BASE = config.storage.publicUrl || 
  `${config.storage.endpoint.replace('https://', 'https://' + config.storage.bucket + '.')}`;