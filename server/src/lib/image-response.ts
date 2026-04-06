import fs from "node:fs";

import { Prisma } from "@prisma/client";

export const imageDetailsInclude = Prisma.validator<Prisma.ImageInclude>()({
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
});

export type ImageWithDetails = Prisma.ImageGetPayload<{
  include: typeof imageDetailsInclude;
}>;

export function serializeImage(image: ImageWithDetails) {
  const imageExists = fs.existsSync(image.imagePath);

  return {
    ...image,
    imageUrl: imageExists ? image.imageUrl : null,
    tags: image.tags.map((entry) => ({
      id: entry.tag.id,
      name: entry.tag.name,
      createdAt: entry.tag.createdAt,
      updatedAt: entry.tag.updatedAt,
    })),
  };
}
