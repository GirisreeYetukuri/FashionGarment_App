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
  return {
    ...image,
    tags: image.tags.map((entry) => ({
      id: entry.tag.id,
      name: entry.tag.name,
      createdAt: entry.tag.createdAt,
      updatedAt: entry.tag.updatedAt,
    })),
  };
}
