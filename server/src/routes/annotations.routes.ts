import { Router } from "express";
import { z } from "zod";

import { asyncHandler } from "../lib/async-handler.js";
import { HttpError } from "../lib/http-error.js";
import { validateWithSchema } from "../lib/validators.js";
import { prisma } from "../lib/prisma.js";

const updateAnnotationSchema = z.object({
  note: z.string().trim().min(1).optional(),
  createdBy: z.string().trim().min(1).nullable().optional(),
});

export const annotationsRouter = Router();

annotationsRouter.patch(
  "/:annotationId",
  asyncHandler(async (req, res) => {
    const annotationId = String(req.params.annotationId);
    const body = validateWithSchema(updateAnnotationSchema, req.body);

    const annotation = await prisma.annotation.findUnique({
      where: { id: annotationId },
    });

    if (!annotation) {
      throw new HttpError(404, "Annotation not found");
    }

    const updated = await prisma.annotation.update({
      where: { id: annotationId },
      data: {
        note: body.note,
        createdBy: body.createdBy === null ? null : body.createdBy,
      },
    });

    res.json({ data: updated });
  }),
);

annotationsRouter.delete(
  "/:annotationId",
  asyncHandler(async (req, res) => {
    const annotationId = String(req.params.annotationId);
    const annotation = await prisma.annotation.findUnique({
      where: { id: annotationId },
      select: { id: true },
    });

    if (!annotation) {
      throw new HttpError(404, "Annotation not found");
    }

    await prisma.annotation.delete({
      where: { id: annotationId },
    });

    res.status(204).send();
  }),
);
