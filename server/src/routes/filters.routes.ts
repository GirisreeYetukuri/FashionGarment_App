import { Router } from "express";

import { asyncHandler } from "../lib/async-handler.js";
import { prisma } from "../lib/prisma.js";

export const filtersRouter = Router();

function uniqueSorted(values: Array<string | null>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b),
  );
}

filtersRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [images, classifications, tags] = await Promise.all([
      prisma.image.findMany({
        select: {
          designerName: true,
          continent: true,
          country: true,
          city: true,
          seasonHint: true,
          capturedAt: true,
          classificationStatus: true,
          source: true,
        },
      }),
      prisma.aiClassification.findMany({
        select: {
          garmentType: true,
          style: true,
          material: true,
          pattern: true,
          season: true,
          occasion: true,
          consumerProfile: true,
          colorPalette: true,
          trendNotes: true,
        },
      }),
      prisma.tag.findMany({
        select: { name: true },
      }),
    ]);

    const years = uniqueSorted(
      images
        .filter((image) => image.capturedAt)
        .map((image) => String(image.capturedAt?.getUTCFullYear() ?? "")),
    ).map(Number);

    const months = uniqueSorted(
      images
        .filter((image) => image.capturedAt)
        .map((image) => String((image.capturedAt?.getUTCMonth() ?? -1) + 1)),
    ).map(Number);

    res.json({
      data: {
        designerName: uniqueSorted(images.map((item) => item.designerName)),
        continent: uniqueSorted(images.map((item) => item.continent)),
        country: uniqueSorted(images.map((item) => item.country)),
        city: uniqueSorted(images.map((item) => item.city)),
        seasonHint: uniqueSorted(images.map((item) => item.seasonHint)),
        classificationStatus: [...new Set(images.map((item) => item.classificationStatus))].sort(),
        source: [...new Set(images.map((item) => item.source))].sort(),
        garmentType: uniqueSorted(classifications.map((item) => item.garmentType)),
        style: uniqueSorted(classifications.map((item) => item.style)),
        material: uniqueSorted(classifications.map((item) => item.material)),
        pattern: uniqueSorted(classifications.map((item) => item.pattern)),
        season: uniqueSorted(classifications.map((item) => item.season)),
        occasion: uniqueSorted(classifications.map((item) => item.occasion)),
        consumerProfile: uniqueSorted(classifications.map((item) => item.consumerProfile)),
        colorPalette: uniqueSorted(classifications.flatMap((item) => item.colorPalette)),
        trendNotes: uniqueSorted(classifications.flatMap((item) => item.trendNotes)),
        tags: uniqueSorted(tags.map((item) => item.name)),
        years,
        months,
      },
    });
  }),
);
