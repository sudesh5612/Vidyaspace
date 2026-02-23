// src/modules/storage/storage.service.ts
import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
import path from "path";
import logger from "../config/logger";

import {
  s3Client,
  BUCKET_NAME,
  PUBLIC_URL_BASE,
} from "../config/s3";
import { config } from "../config/env";
import { storageRepository } from "./storage.repository";

// Allowed image types
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp'
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

/**
 * Generate public URL for file
 * If USE_PROXY_URLS=true, returns API proxy URL
 * Otherwise, returns direct CDN URL
 */
const generatePublicUrl = (fileId: string, s3Key: string): string => {
  if (config.storage.useProxyUrls) {
    return `${config.api.baseUrl}/api/storage/images/${fileId}`;
  }
  return `${PUBLIC_URL_BASE}/${s3Key}`;
};

/**
 * Generate unique file key
 * Uses organization slug for readable folder structure: org-slug/images/filename
 */
const generateKey = (
  originalName: string,
  organizationSlug: string,
  category = "question_images"
) => {
  const ext = path.extname(originalName);
  const safeName = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9-_]/g, "-");

  // Sanitize organization slug for S3 key
  const safeOrgSlug = organizationSlug.replace(/[^a-zA-Z0-9-_]/g, "-").toLowerCase();

  return `${safeOrgSlug}/${category}/${Date.now()}-${safeName}-${crypto
    .randomBytes(6)
    .toString("hex")}${ext}`;
};

/**
 * Validate image file
 */
const validateImageFile = (file: Express.Multer.File) => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    throw new Error(`Invalid file type. Allowed types: ${ALLOWED_IMAGE_TYPES.join(', ')}`);
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
  }
};

export const storageService = {
  /**
   * Presigned URL for frontend upload
   */
  getPresignedUploadUrl: async ({
    fileName,
    fileType,
    category,
    organizationSlug,
  }: {
    fileName: string;
    fileType: string;
    category?: string;
    userId: string;
    organizationId: string;
    organizationSlug: string;
  }) => {
    // Validate file type
    if (!ALLOWED_IMAGE_TYPES.includes(fileType)) {
      throw new Error(`Invalid file type. Allowed types: ${ALLOWED_IMAGE_TYPES.join(', ')}`);
    }

    const key = generateKey(fileName, organizationSlug, category);

    const uploadUrl = await getSignedUrl(
      s3Client,
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        ContentType: fileType,
        ACL: "public-read",
      }),
      { expiresIn: 300 }
    );

    return {
      uploadUrl,
      fileKey: key,
      fileUrl: `${PUBLIC_URL_BASE}/${key}`,
      expiresIn: 300,
    };
  },

  /**
   * Backend upload - Direct file upload to S3
   */
  uploadFile: async ({
    file,
    userId,
    organizationId,
    organizationSlug,
    category = "images",
  }: {
    file: Express.Multer.File;
    userId: string;
    organizationId: string;
    organizationSlug: string;
    category?: string;
  }) => {
    // Validate image
    validateImageFile(file);

    const key = generateKey(file.originalname, organizationSlug, category);

    logger.info("[StorageService] Uploading file to S3", {
      key,
      size: file.size,
      type: file.mimetype,
    });

    try {
      // Upload to S3
      await s3Client.send(
        new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          ACL: "public-read",
        })
      );

      // Save metadata to database with temporary URL
      const fileRecord = await storageRepository.createFile({
        filename: file.originalname,
        s3Key: key,
        url: `${PUBLIC_URL_BASE}/${key}`, // Store direct URL in DB
        userId,
        organizationId,
        size: file.size,
        type: file.mimetype,
        category,
      });

      // Generate the appropriate public URL based on configuration
      const publicUrl = generatePublicUrl(fileRecord.id, key);

      logger.info("[StorageService] File uploaded successfully", { 
        fileId: fileRecord.id,
        useProxy: config.storage.useProxyUrls 
      });

      // Return file record with the configured URL
      return {
        ...fileRecord,
        url: publicUrl, // Override with proxy or direct URL based on config
      };
    } catch (error) {
      logger.error("[StorageService] Upload failed", { error, key });
      throw new Error("Failed to upload file to storage");
    }
  },

  /**
   * Upload image and return simple URL
   */
  uploadImage: async ({
    file,
    userId,
    organizationId,
    organizationSlug,
  }: {
    file: Express.Multer.File;
    userId: string;
    organizationId: string;
    organizationSlug: string;
  }) => {
    const fileRecord = await storageService.uploadFile({
      file,
      userId,
      organizationId,
      organizationSlug,
      category: "images",
    });

    // Return both the file ID and public URL (already has correct URL from uploadFile)
    return {
      id: fileRecord.id,
      url: fileRecord.url, // This now contains the configured URL (proxy or direct)
      filename: fileRecord.filename,
      size: fileRecord.size,
    };
  },

  /**
   * Get file metadata by ID
   */
  getFile: async (id: string) => {
    return storageRepository.getFileById(id);
  },

  /**
   * Get file stream from S3 (for proxying through API)
   */
  getFileStream: async (id: string) => {
    const file = await storageRepository.getFileById(id);
    if (!file) throw new Error("File not found");

    // Use s3Key directly from database instead of parsing URL
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: file.s3Key,
    });

    const response = await s3Client.send(command);

    return {
      stream: response.Body,
      contentType: file.type,
      contentLength: file.size,
      filename: file.filename,
    };
  },

  /**
   * Delete file from S3 and database
   */
  deleteFile: async (id: string, userId: string) => {
    const file = await storageRepository.getFileById(id);
    if (!file) throw new Error("File not found");

    // Check ownership
    if (file.userId !== userId) {
      throw new Error("Unauthorized to delete this file");
    }

    const key = file.url.replace(`${PUBLIC_URL_BASE}/`, "");

    try {
      // Delete from S3
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: key,
        })
      );

      // Delete from database
      await storageRepository.deleteFile(id);

      logger.info("[StorageService] File deleted", { fileId: id, key });

      return true;
    } catch (error) {
      logger.error("[StorageService] Delete failed", { error, id, key });
      throw new Error("Failed to delete file");
    }
  },

  /**
   * Get files by organization
   */
  getOrganizationFiles: async (organizationId: string, category?: string) => {
    return storageRepository.getFilesByOrganization(organizationId, category);
  },
};
