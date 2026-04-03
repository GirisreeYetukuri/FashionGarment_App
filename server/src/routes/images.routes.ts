import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";

import { prisma } from "../lib/prisma.js";

const listImagesQuerySchema = z.object({
  designerName: z.string().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  classificationStatus: z.enum(["PENDING", "COMPLETED", "FAILED"]).optional(),
  garmentType: z.string().optional(),
  style: z.string().optional(),
  season: z.string().optional(),
  occasion: z.string().optional(),
  search: z.string().optional(),
});

const createAnnotationBodySchema = z.object({
  note: z.string().trim().min(1, "Note is required"),
  createdBy: z.string().trim().min(1).optional(),
});

export const imagesRouter = Router();

imagesRouter.get("/", async (req, res, next) => {
  try {
    const query = listImagesQuerySchema.parse(req.query);

    const where: Prisma.ImageWhereInput = {
      designerName: query.designerName,
      country: query.country,
      city: query.city,
      classificationStatus: query.classificationStatus,
      aiClassification: {
        is: {
          garmentType: query.garmentType,
          style: query.style,
          season: query.season,
          occasion: query.occasion,
        },
      },
    };

    if (
      !query.garmentType &&
      !query.style &&
      !query.season &&
      !query.occasion
    ) {
      delete where.aiClassification;
    }

    if (query.search) {
      where.OR = [
        {
          title: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          notes: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          aiClassification: {
            is: {
              description: {
                contains: query.search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          annotations: {
            some: {
              note: {
                contains: query.search,
                mode: "insensitive",
              },
            },
          },
        },
      ];
    }

    const images = await prisma.image.findMany({
      where,
      include: {
        aiClassification: true,
        annotations: {
          orderBy: {
            createdAt: "desc",
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({ data: images });
  } catch (error) {
    next(error);
  }
});

imagesRouter.get("/:id", async (req, res, next) => {
  try {
    const image = await prisma.image.findUnique({
      where: { id: req.params.id },
      include: {
        aiClassification: true,
        annotations: {
          orderBy: {
            createdAt: "desc",
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    if (!image) {
      return res.status(404).json({ message: "Image not found" });
    }

    return res.json({ data: image });
  } catch (error) {
    return next(error);
  }
});

imagesRouter.post("/:id/annotations", async (req, res, next) => {
  try {
    const body = createAnnotationBodySchema.parse(req.body);

    const image = await prisma.image.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });

    if (!image) {
      return res.status(404).json({ message: "Image not found" });
    }

    const annotation = await prisma.annotation.create({
      data: {
        imageId: req.params.id,
        note: body.note,
        createdBy: body.createdBy,
      },
    });

    return res.status(201).json({ data: annotation });
  } catch (error) {
    return next(error);
  }
});
