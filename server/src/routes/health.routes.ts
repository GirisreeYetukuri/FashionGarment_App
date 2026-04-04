import { Router } from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { prisma } from "../lib/prisma.js";
import { getClassifierHealth } from "../services/ai-classifier.js";

export const healthRouter = Router();

healthRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "ok",
      database: "connected",
      classifier: getClassifierHealth(),
      timestamp: new Date().toISOString(),
    });
  }),
);
