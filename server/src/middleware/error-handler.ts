import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";

import { HttpError } from "../lib/http-error.js";

function logUnexpectedError(error: unknown, req: Request) {
  console.error("Unhandled API error", {
    method: req.method,
    path: req.originalUrl,
    error,
  });
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof HttpError) {
    if (error.statusCode >= 500) {
      logUnexpectedError(error, req);
    }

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
    logUnexpectedError(error, req);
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
    logUnexpectedError(error, req);
    res.status(400).json({
      message: "Invalid database payload",
    });
    return;
  }

  logUnexpectedError(error, req);
  res.status(500).json({
    message: "Internal server error",
    details: {
      method: req.method,
      path: req.originalUrl,
    },
  });
}
