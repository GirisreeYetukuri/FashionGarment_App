import type { Prisma } from "@prisma/client";

type MockClassificationInput = {
  originalFilename: string;
  designerName?: string | null;
  country?: string | null;
  city?: string | null;
};

type MockClassificationResult = {
  description: string;
  garmentType: string | null;
  style: string | null;
  material: string | null;
  colorPalette: string[];
  pattern: string | null;
  season: string | null;
  occasion: string | null;
  consumerProfile: string | null;
  trendNotes: string[];
  locationContext: string | null;
  confidence: number;
  rawModelOutput: Prisma.InputJsonValue;
};

function inferGarmentType(filename: string) {
  const normalized = filename.toLowerCase();

  if (normalized.includes("dress")) return "Dress";
  if (normalized.includes("shirt")) return "Shirt";
  if (normalized.includes("jacket")) return "Jacket";
  if (normalized.includes("pant") || normalized.includes("trouser")) return "Trousers";
  if (normalized.includes("skirt")) return "Skirt";
  if (normalized.includes("top")) return "Top";

  return "Garment";
}

function inferStyle(country?: string | null) {
  if (!country) {
    return "Contemporary";
  }

  if (country.toLowerCase() === "india") {
    return "Bohemian";
  }

  return "Contemporary";
}

export async function classifyImageWithMockModel(
  input: MockClassificationInput,
): Promise<MockClassificationResult> {
  const garmentType = inferGarmentType(input.originalFilename);
  const style = inferStyle(input.country);
  const locationContext = [input.city, input.country].filter(Boolean).join(", ") || "Field capture";

  return {
    description: `${style} ${garmentType.toLowerCase()} inspiration captured${
      input.city || input.country ? ` in ${locationContext}` : ""
    } for future fashion reference.`,
    garmentType,
    style,
    material: "Cotton",
    colorPalette: ["Earth", "Red"],
    pattern: "Textured",
    season: "Spring",
    occasion: "Casual",
    consumerProfile: "Women",
    trendNotes: ["Artisan influence", "Field inspiration"],
    locationContext,
    confidence: 0.84,
    rawModelOutput: {
      provider: "mock-classifier",
      version: "v1",
      input,
    },
  };
}
