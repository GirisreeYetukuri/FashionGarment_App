import { ClassificationStatus, ImageSource, Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";

import { asyncHandler } from "../lib/async-handler.js";
import { HttpError } from "../lib/http-error.js";
import { imageDetailsInclude, serializeImage } from "../lib/image-response.js";
import { prisma } from "../lib/prisma.js";
import { toPublicImagePath, upload } from "../lib/upload.js";
import { validateWithSchema } from "../lib/validators.js";
import { classifyImage } from "../services/ai-classifier.js";

const optionalStringField = () =>
  z.preprocess((value) => {
    if (typeof value !== "string") {
      return value;
    }

    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed;
  }, z.string().trim().min(1).optional());

const optionalDateField = () =>
  z.preprocess((value) => {
    if (value === "") {
      return undefined;
    }

    return value;
  }, z.coerce.date().optional());

const listImagesQuerySchema = z.object({
  designerName: optionalStringField(),
  country: optionalStringField(),
  city: optionalStringField(),
  continent: optionalStringField(),
  classificationStatus: z.nativeEnum(ClassificationStatus).optional(),
  garmentType: optionalStringField(),
  style: optionalStringField(),
  material: optionalStringField(),
  pattern: optionalStringField(),
  season: optionalStringField(),
  occasion: optionalStringField(),
  consumerProfile: optionalStringField(),
  colorPalette: optionalStringField(),
  trendNote: optionalStringField(),
  source: z.nativeEnum(ImageSource).optional(),
  year: z.coerce.number().int().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  tag: optionalStringField(),
  search: optionalStringField(),
}).refine((value) => !(value.month && !value.year), {
  message: "year is required when month is provided",
  path: ["month"],
});

const createImageBodySchema = z.object({
  title: optionalStringField().pipe(z.string().max(120).optional()),
  designerName: optionalStringField().pipe(z.string().max(120).optional()),
  source: z.nativeEnum(ImageSource).default(ImageSource.FIELD),
  capturedAt: optionalDateField(),
  seasonHint: optionalStringField().pipe(z.string().max(50).optional()),
  continent: optionalStringField().pipe(z.string().max(80).optional()),
  country: optionalStringField().pipe(z.string().max(80).optional()),
  city: optionalStringField().pipe(z.string().max(80).optional()),
  notes: optionalStringField(),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value) => {
      if (!value) {
        return [];
      }

      const raw = Array.isArray(value) ? value : value.split(",");
      return raw.map((tag) => tag.trim()).filter(Boolean);
    }),
});

const updateImageBodySchema = createImageBodySchema.partial().extend({
  classificationStatus: z.nativeEnum(ClassificationStatus).optional(),
});

const createAnnotationBodySchema = z.object({
  note: z.string().trim().min(1, "Note is required"),
  createdBy: z.string().trim().min(1).optional(),
});

const upsertClassificationBodySchema = z.object({
  description: z.string().trim().min(1),
  garmentType: z.string().trim().min(1).optional().nullable(),
  style: z.string().trim().min(1).optional().nullable(),
  material: z.string().trim().min(1).optional().nullable(),
  colorPalette: z.array(z.string().trim().min(1)).default([]),
  pattern: z.string().trim().min(1).optional().nullable(),
  season: z.string().trim().min(1).optional().nullable(),
  occasion: z.string().trim().min(1).optional().nullable(),
  consumerProfile: z.string().trim().min(1).optional().nullable(),
  trendNotes: z.array(z.string().trim().min(1)).default([]),
  locationContext: z.string().trim().min(1).optional().nullable(),
  confidence: z.number().min(0).max(1).optional().nullable(),
  rawModelOutput: z.unknown().optional(),
  status: z.nativeEnum(ClassificationStatus).default(ClassificationStatus.COMPLETED),
});

const attachTagsBodySchema = z.object({
  tags: z.array(z.string().trim().min(1)).min(1),
});

function normalizeOptionalValue<T>(value: T | null | undefined) {
  return value ?? undefined;
}

function getRouteId(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && value.length > 0) {
    return value[0];
  }

  throw new HttpError(400, "Route parameter is required");
}

function buildCapturedAtRange(year?: number, month?: number) {
  if (!year) {
    return undefined;
  }

  if (!month) {
    return {
      gte: new Date(Date.UTC(year, 0, 1)),
      lt: new Date(Date.UTC(year + 1, 0, 1)),
    };
  }

  return {
    gte: new Date(Date.UTC(year, month - 1, 1)),
    lt: new Date(Date.UTC(year, month, 1)),
  };
}

function buildImageWhere(query: z.infer<typeof listImagesQuerySchema>): Prisma.ImageWhereInput {
  const where: Prisma.ImageWhereInput = {
    designerName: query.designerName,
    country: query.country,
    city: query.city,
    continent: query.continent,
    classificationStatus: query.classificationStatus,
    source: query.source,
    capturedAt: buildCapturedAtRange(query.year, query.month),
  };

  const classificationFilters = {
    garmentType: query.garmentType,
    style: query.style,
    material: query.material,
    pattern: query.pattern,
    season: query.season,
    occasion: query.occasion,
    consumerProfile: query.consumerProfile,
  };

  const hasClassificationFilter = Object.values(classificationFilters).some(Boolean);
  if (hasClassificationFilter) {
    where.aiClassification = {
      is: classificationFilters,
    };
  }

  if (query.colorPalette || query.trendNote) {
    where.aiClassification = {
      is: {
        ...(where.aiClassification && "is" in where.aiClassification ? where.aiClassification.is : {}),
        ...(query.colorPalette
          ? {
              colorPalette: {
                has: query.colorPalette,
              },
            }
          : {}),
        ...(query.trendNote
          ? {
              trendNotes: {
                has: query.trendNote,
              },
            }
          : {}),
      },
    };
  }

  if (query.tag) {
    where.tags = {
      some: {
        tag: {
          name: query.tag,
        },
      },
    };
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
        originalFilename: {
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
      {
        tags: {
          some: {
            tag: {
              name: {
                contains: query.search,
                mode: "insensitive",
              },
            },
          },
        },
      },
    ];
  }

  return where;
}

async function ensureImageExists(imageId: string) {
  const image = await prisma.image.findUnique({
    where: { id: imageId },
    select: { id: true },
  });

  if (!image) {
    throw new HttpError(404, "Image not found");
  }
}

async function saveClassificationForImage(
  imageId: string,
  classification: z.infer<typeof upsertClassificationBodySchema>,
) {
  await prisma.aiClassification.upsert({
    where: { imageId },
    update: {
      description: classification.description,
      garmentType: normalizeOptionalValue(classification.garmentType),
      style: normalizeOptionalValue(classification.style),
      material: normalizeOptionalValue(classification.material),
      colorPalette: classification.colorPalette,
      pattern: normalizeOptionalValue(classification.pattern),
      season: normalizeOptionalValue(classification.season),
      occasion: normalizeOptionalValue(classification.occasion),
      consumerProfile: normalizeOptionalValue(classification.consumerProfile),
      trendNotes: classification.trendNotes,
      locationContext: normalizeOptionalValue(classification.locationContext),
      confidence: normalizeOptionalValue(classification.confidence),
      rawModelOutput: classification.rawModelOutput as Prisma.InputJsonValue | undefined,
    },
    create: {
      imageId,
      description: classification.description,
      garmentType: normalizeOptionalValue(classification.garmentType),
      style: normalizeOptionalValue(classification.style),
      material: normalizeOptionalValue(classification.material),
      colorPalette: classification.colorPalette,
      pattern: normalizeOptionalValue(classification.pattern),
      season: normalizeOptionalValue(classification.season),
      occasion: normalizeOptionalValue(classification.occasion),
      consumerProfile: normalizeOptionalValue(classification.consumerProfile),
      trendNotes: classification.trendNotes,
      locationContext: normalizeOptionalValue(classification.locationContext),
      confidence: normalizeOptionalValue(classification.confidence),
      rawModelOutput: classification.rawModelOutput as Prisma.InputJsonValue | undefined,
    },
  });

  await prisma.image.update({
    where: { id: imageId },
    data: {
      classificationStatus: classification.status,
    },
  });
}

async function classifyAndPersistImage(
  imageId: string,
  input: Parameters<typeof classifyImage>[0],
) {
  try {
    const classification = await classifyImage(input);

    await saveClassificationForImage(imageId, {
      ...classification,
      status: ClassificationStatus.COMPLETED,
    });
  } catch (error) {
    await prisma.image.update({
      where: { id: imageId },
      data: {
        classificationStatus: ClassificationStatus.FAILED,
      },
    });

    console.error("Image classification failed", {
      imageId,
      error,
    });
  }
}

async function connectTags(imageId: string, tags: string[]) {
  if (!tags.length) {
    return;
  }

  const uniqueTags = [...new Set(tags)];

  await prisma.$transaction(async (tx) => {
    for (const name of uniqueTags) {
      const tag = await tx.tag.upsert({
        where: { name },
        update: {},
        create: { name },
      });

      await tx.imageTag.upsert({
        where: {
          imageId_tagId: {
            imageId,
            tagId: tag.id,
          },
        },
        update: {},
        create: {
          imageId,
          tagId: tag.id,
        },
      });
    }
  });
}

export const imagesRouter = Router();

imagesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = validateWithSchema(listImagesQuerySchema, req.query);

    const images = await prisma.image.findMany({
      where: buildImageWhere(query),
      include: imageDetailsInclude,
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({ data: images.map(serializeImage) });
  }),
);

imagesRouter.post(
  "/",
  upload.single("image"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new HttpError(400, "Image file is required");
    }

    const body = validateWithSchema(createImageBodySchema, req.body);

    const image = await prisma.image.create({
      data: {
        imagePath: req.file.path,
        imageUrl: toPublicImagePath(req.file.filename),
        originalFilename: req.file.originalname,
        title: body.title,
        designerName: body.designerName,
        source: body.source,
        capturedAt: body.capturedAt,
        seasonHint: body.seasonHint,
        continent: body.continent,
        country: body.country,
        city: body.city,
        notes: body.notes,
      },
      include: imageDetailsInclude,
    });

    await connectTags(image.id, body.tags);
    const classificationInput = {
      imagePath: req.file.path,
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      designerName: body.designerName,
      continent: body.continent,
      country: body.country,
      city: body.city,
      seasonHint: body.seasonHint,
      notes: body.notes,
    };

    const hydratedImage = await prisma.image.findUniqueOrThrow({
      where: { id: image.id },
      include: imageDetailsInclude,
    });

    res.status(201).json({ data: serializeImage(hydratedImage) });

    void classifyAndPersistImage(image.id, classificationInput);
  }),
);

imagesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const imageId = getRouteId(req.params.id);
    const image = await prisma.image.findUnique({
      where: { id: imageId },
      include: imageDetailsInclude,
    });

    if (!image) {
      throw new HttpError(404, "Image not found");
    }

    res.json({ data: serializeImage(image) });
  }),
);

imagesRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const imageId = getRouteId(req.params.id);
    const body = validateWithSchema(updateImageBodySchema, req.body);

    await ensureImageExists(imageId);

    await prisma.image.update({
      where: { id: imageId },
      data: {
        title: body.title,
        designerName: body.designerName,
        source: body.source,
        capturedAt: body.capturedAt,
        seasonHint: body.seasonHint,
        continent: body.continent,
        country: body.country,
        city: body.city,
        notes: body.notes,
        classificationStatus: body.classificationStatus,
      },
      include: imageDetailsInclude,
    });

    if (body.tags !== undefined) {
      await prisma.imageTag.deleteMany({
        where: { imageId },
      });
      await connectTags(imageId, body.tags);
    }

    const hydratedImage = await prisma.image.findUniqueOrThrow({
      where: { id: imageId },
      include: imageDetailsInclude,
    });

    res.json({ data: serializeImage(hydratedImage) });
  }),
);

imagesRouter.post(
  "/:id/classification",
  asyncHandler(async (req, res) => {
    const imageId = getRouteId(req.params.id);
    const body = validateWithSchema(upsertClassificationBodySchema, req.body);

    await ensureImageExists(imageId);

    await saveClassificationForImage(imageId, body);

    const classification = await prisma.aiClassification.findUniqueOrThrow({
      where: { imageId },
    });

    res.status(201).json({ data: classification });
  }),
);

imagesRouter.get(
  "/:id/annotations",
  asyncHandler(async (req, res) => {
    const imageId = getRouteId(req.params.id);
    await ensureImageExists(imageId);

    const annotations = await prisma.annotation.findMany({
      where: { imageId },
      orderBy: { createdAt: "desc" },
    });

    res.json({ data: annotations });
  }),
);

imagesRouter.post(
  "/:id/annotations",
  asyncHandler(async (req, res) => {
    const imageId = getRouteId(req.params.id);
    const body = validateWithSchema(createAnnotationBodySchema, req.body);

    await ensureImageExists(imageId);

    const annotation = await prisma.annotation.create({
      data: {
        imageId,
        note: body.note,
        createdBy: body.createdBy,
      },
    });

    res.status(201).json({ data: annotation });
  }),
);

imagesRouter.post(
  "/:id/tags",
  asyncHandler(async (req, res) => {
    const imageId = getRouteId(req.params.id);
    const body = validateWithSchema(attachTagsBodySchema, req.body);

    await ensureImageExists(imageId);
    await connectTags(imageId, body.tags);

    const image = await prisma.image.findUniqueOrThrow({
      where: { id: imageId },
      include: imageDetailsInclude,
    });

    res.status(201).json({ data: serializeImage(image) });
  }),
);
