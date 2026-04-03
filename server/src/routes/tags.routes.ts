import { Router } from "express";
import { z } from "zod";

import { asyncHandler } from "../lib/async-handler.js";
import { validateWithSchema } from "../lib/validators.js";
import { prisma } from "../lib/prisma.js";

const createTagSchema = z.object({
  name: z.string().trim().min(1).max(50),
});

export const tagsRouter = Router();

tagsRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const tags = await prisma.tag.findMany({
      orderBy: {
        name: "asc",
      },
    });

    res.json({ data: tags });
  }),
);

tagsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = validateWithSchema(createTagSchema, req.body);

    const tag = await prisma.tag.upsert({
      where: { name: body.name },
      update: {},
      create: {
        name: body.name,
      },
    });

    res.status(201).json({ data: tag });
  }),
);
