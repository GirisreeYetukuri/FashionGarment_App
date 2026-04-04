import fs from "node:fs";
import path from "node:path";

import multer from "multer";
import type { FileFilterCallback } from "multer";
import type { Request } from "express";

import { env } from "../config/env.js";
import { HttpError } from "./http-error.js";

fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req: Request, _file, cb) => {
    fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
    cb(null, env.UPLOAD_DIR);
  },
  filename: (_req: Request, file, cb) => {
    const timestamp = Date.now();
    const sanitized = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
    cb(null, `${timestamp}-${sanitized}`);
  },
});

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export const upload = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
  },
  fileFilter: (_req: Request, file, cb: FileFilterCallback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      cb(new HttpError(400, "Unsupported file type"));
      return;
    }

    cb(null, true);
  },
});

export function toPublicImagePath(filename: string) {
  return path.posix.join("/uploads", filename);
}
