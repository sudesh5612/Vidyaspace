// src/types/express.d.ts
import "express";

declare global {
  namespace Express {
    interface Request {
      // Clerk's auth object (requiredAuth adds this)
      auth?: {
        userId: string;
        sessionId?: string | null;
        orgId?: string | null;
      };

      // Your mapped user data after sync middleware
      user?: {
        id: string;
        email?: string | null;
        firstName?: string | null;
        lastName?: string | null;
        role?: string | null;
      };

      // Clerk userId shortcut you added
      clerkUserId?: string;

      // Organization added by your sync middleware
      activeOrganization?: {
        id: string;
        name: string;
        slug: string;
      } | null;

      // Multer file(s)
      file?: Express.Multer.File; // single file
      files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] }; // multiple files
    }
  }
}

// Module required so TS loads this file
export {};
