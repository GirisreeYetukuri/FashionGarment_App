import { Router } from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { prisma } from "../lib/prisma.js";
import { getClassifierHealth, probeClassifier } from "../services/ai-classifier.js";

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

healthRouter.get(
  "/classifier",
  asyncHandler(async (_req, res) => {
    const result = await probeClassifier();

    res.status(result.reachable ? 200 : 503).json(result);
  }),
);
