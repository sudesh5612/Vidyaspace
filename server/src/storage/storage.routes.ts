// src/modules/storage/storage.routes.ts
import { Router } from "express";
import multer from "multer";
import { requireAuth } from "@clerk/express";
import { syncUserWithOrg } from "../middleware/userSync";
import { storageController } from "./storage.controller";

const router = Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  }
});

// === Public Routes (no auth required) ===

// Serve image through API (proxy) - public for <img> tag usage
router.get("/images/:id", storageController.serveImage);

// Auth + org sync (same as Tests)
router.use(requireAuth());
router.use(syncUserWithOrg);

// === Upload Routes ===

// Presigned URL (frontend upload to S3 directly)
router.post("/upload-url", storageController.getUploadUrl);

// Backend upload (file goes through API to S3)
router.post("/upload", upload.single("file"), storageController.uploadFile);

// Image upload (specialized endpoint for images)
router.post("/images/upload", upload.single("image"), storageController.uploadImage);

// === Retrieval Routes ===

// Get file metadata by id
router.get("/:id", storageController.getFile);

// Get organization files (with optional category filter)
router.get("/", storageController.getOrganizationFiles);

// === Delete Routes ===

// Delete file
router.delete("/:id", storageController.deleteFile);

export default router;
