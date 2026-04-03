import { Router } from "express";

import { prisma } from "../lib/prisma.js";

export const filtersRouter = Router();

filtersRouter.get("/", async (_req, res, next) => {
  try {
    const [
      designers,
      countries,
      cities,
      garmentTypes,
      styles,
      seasons,
      occasions,
      statuses,
    ] = await Promise.all([
      prisma.image.findMany({
        where: { designerName: { not: null } },
        distinct: ["designerName"],
        select: { designerName: true },
        orderBy: { designerName: "asc" },
      }),
      prisma.image.findMany({
        where: { country: { not: null } },
        distinct: ["country"],
        select: { country: true },
        orderBy: { country: "asc" },
      }),
      prisma.image.findMany({
        where: { city: { not: null } },
        distinct: ["city"],
        select: { city: true },
        orderBy: { city: "asc" },
      }),
      prisma.aiClassification.findMany({
        where: { garmentType: { not: null } },
        distinct: ["garmentType"],
        select: { garmentType: true },
        orderBy: { garmentType: "asc" },
      }),
      prisma.aiClassification.findMany({
        where: { style: { not: null } },
        distinct: ["style"],
        select: { style: true },
        orderBy: { style: "asc" },
      }),
      prisma.aiClassification.findMany({
        where: { season: { not: null } },
        distinct: ["season"],
        select: { season: true },
        orderBy: { season: "asc" },
      }),
      prisma.aiClassification.findMany({
        where: { occasion: { not: null } },
        distinct: ["occasion"],
        select: { occasion: true },
        orderBy: { occasion: "asc" },
      }),
      prisma.image.findMany({
        distinct: ["classificationStatus"],
        select: { classificationStatus: true },
        orderBy: { classificationStatus: "asc" },
      }),
    ]);

    res.json({
      data: {
        designerName: designers.flatMap((item) => item.designerName ?? []),
        country: countries.flatMap((item) => item.country ?? []),
        city: cities.flatMap((item) => item.city ?? []),
        garmentType: garmentTypes.flatMap((item) => item.garmentType ?? []),
        style: styles.flatMap((item) => item.style ?? []),
        season: seasons.flatMap((item) => item.season ?? []),
        occasion: occasions.flatMap((item) => item.occasion ?? []),
        classificationStatus: statuses.map((item) => item.classificationStatus),
      },
    });
  } catch (error) {
    next(error);
  }
});
