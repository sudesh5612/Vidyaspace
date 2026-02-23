// src/modules/storage/storage.controller.ts
import { Request, Response } from "express";
import { storageService } from "./storage.service";
import { sendError, sendSuccess } from "../utils/response";
import logger from "../config/logger";
import { Readable } from "stream";

export const storageController = {
  /**
   * Generate presigned upload URL
   */
  getUploadUrl: async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const organizationId = req.activeOrganization?.id;
      const organizationSlug = req.activeOrganization?.slug;

      if (!userId || !organizationId || !organizationSlug) {
        return sendError(res, "Unauthorized", 401);
      }

      const { fileName, fileType, category } = req.body;

      if (!fileName || !fileType) {
        return sendError(res, "fileName and fileType are required", 400);
      }

      const data = await storageService.getPresignedUploadUrl({
        fileName,
        fileType,
        category,
        userId,
        organizationId,
        organizationSlug,
      });

      return sendSuccess(res, data, "Upload URL generated");
    } catch (error) {
      logger.error("[StorageController] getUploadUrl", { error });
      const errorMessage = error instanceof Error ? error.message : "Failed to generate upload URL";
      return sendError(res, errorMessage, 500);
    }
  },

  /**
   * Backend upload - Upload image directly
   */
  uploadFile: async (
    req: Request & { file?: Express.Multer.File },
    res: Response
  ) => {
    try {
      if (!req.file) {
        return sendError(res, "No file provided", 400);
      }

      const userId = req.user!.id;
      const organizationId = req.activeOrganization!.id;
      const organizationSlug = req.activeOrganization!.slug;

      const file = await storageService.uploadFile({
        file: req.file,
        userId,
        organizationId,
        organizationSlug,
      });

      return sendSuccess(res, file, "File uploaded successfully", 201);
    } catch (error) {
      logger.error("[StorageController] uploadFile", { error });
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      return sendError(res, errorMessage, 400);
    }
  },

  /**
   * Upload image - Simplified endpoint for image uploads
   */
  uploadImage: async (
    req: Request & { file?: Express.Multer.File },
    res: Response
  ) => {
    try {
      if (!req.file) {
        return sendError(res, "No image file provided", 400);
      }

      const userId = req.user!.id;
      const organizationId = req.activeOrganization!.id;
      const organizationSlug = req.activeOrganization!.slug;

      const result = await storageService.uploadImage({
        file: req.file,
        userId,
        organizationId,
        organizationSlug,
      });

      return sendSuccess(res, result, "Image uploaded successfully", 201);
    } catch (error) {
      logger.error("[StorageController] uploadImage", { error });
      const errorMessage = error instanceof Error ? error.message : "Image upload failed";
      return sendError(res, errorMessage, 400);
    }
  },

  /**
   * Get file metadata
   */
  getFile: async (req: Request, res: Response) => {
    try {
      const file = await storageService.getFile(req.params.id);
      if (!file) return sendError(res, "File not found", 404);
      return sendSuccess(res, file, "File fetched");
    } catch (error) {
      logger.error("[StorageController] getFile", { error });
      return sendError(res, "Failed to fetch file", 500);
    }
  },

  /**
   * Serve image - Proxy image through API
   */
  serveImage: async (req: Request, res: Response) => {
    try {
      const { stream, contentType, contentLength, filename } =
        await storageService.getFileStream(req.params.id);

      // Set response headers
      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Length", contentLength);
      res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
      res.setHeader("Cache-Control", "public, max-age=31536000"); // Cache for 1 year
      
      // Allow cross-origin access for images (needed when UI is on different origin during development)
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");

      // Stream the file
      if (stream instanceof Readable) {
        stream.pipe(res);
      } else {
        // Handle AWS SDK v3 stream
        const nodeStream = Readable.from(stream as any);
        nodeStream.pipe(res);
      }
    } catch (error) {
      logger.error("[StorageController] serveImage", { error });
      return sendError(res, "Failed to serve image", 404);
    }
  },

  /**
   * Delete file
   */
  deleteFile: async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      await storageService.deleteFile(req.params.id, userId);
      return sendSuccess(res, null, "File deleted successfully");
    } catch (error) {
      logger.error("[StorageController] deleteFile", { error });
      const errorMessage = error instanceof Error ? error.message : "Failed to delete file";
      return sendError(res, errorMessage, 400);
    }
  },

  /**
   * Get organization files
   */
  getOrganizationFiles: async (req: Request, res: Response) => {
    try {
      const organizationId = req.activeOrganization!.id;
      const category = req.query.category as string | undefined;

      const files = await storageService.getOrganizationFiles(organizationId, category);
      return sendSuccess(res, files, "Files fetched");
    } catch (error) {
      logger.error("[StorageController] getOrganizationFiles", { error });
      return sendError(res, "Failed to fetch files", 500);
    }
  },
};
