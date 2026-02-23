/**
 * Multer configuration for file uploads
 * Using memory storage to process files before uploading to DigitalOcean Spaces
 */
import multer from "multer";
import { Request } from "express";

// Configure multer to use memory storage
const storage = multer.memoryStorage();

/**
 * Multer file filter callback type
 * (multer does NOT export this type correctly)
 */
type FileFilterCallback = (
  error: Error | null,
  acceptFile: boolean
) => void;

/**
 * File filter to validate file types
 */
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
) => {
  const allowedMimeTypes = [
    // Images
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",

    // Videos
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
    "video/x-msvideo",
    "video/webm",

    // Documents
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",

    // Archives
    "application/zip",
    "application/x-rar-compressed",

    // Text
    "text/plain",
    "text/csv",

    // Audio
    "audio/mpeg",
    "audio/wav",
    "audio/ogg",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`), false);
  }
};

// Multer configuration
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
    files: 10,
  },
});

// Single file upload
export const uploadSingle = upload.single("file");

// Multiple files upload
export const uploadMultiple = upload.array("files", 10);

// Mixed fields upload
export const uploadFields = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "video", maxCount: 1 },
  { name: "documents", maxCount: 5 },
]);
