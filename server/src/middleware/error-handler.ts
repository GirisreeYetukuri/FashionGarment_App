import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";

import { HttpError } from "../lib/http-error.js";

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  console.error(error);

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      message: error.message,
      details: error.details,
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Validation failed",
      details: error.flatten(),
    });
    return;
  }

  if (error instanceof multer.MulterError) {
    const multerError = error;
    res.status(400).json({
      message: multerError.message,
      details: {
        code: multerError.code,
        field: multerError.field,
      },
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    res.status(400).json({
      message: "Database request failed",
      details: {
        code: error.code,
        meta: error.meta,
      },
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({
      message: "Invalid database payload",
    });
    return;
  }

  res.status(500).json({
    message: "Internal server error",
    details: {
      method: req.method,
      path: req.originalUrl,
    },
  });
}
