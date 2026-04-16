import fs from "node:fs/promises";

import type { Prisma } from "@prisma/client";
import { z } from "zod";

import { env } from "../config/env.js";

export type ImageClassificationInput = {
  imagePath: string;
  originalFilename: string;
  mimeType?: string | null;
  designerName?: string | null;
  country?: string | null;
  city?: string | null;
  continent?: string | null;
  seasonHint?: string | null;
  notes?: string | null;
};

export type ImageClassificationResult = {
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

export type ClassifierHealth = {
  mode: "auto" | "huggingface" | "mock";
  activeProvider: "huggingface" | "mock";
  configuredModel: string;
  hasToken: boolean;
};

export type ClassifierProbeResult = ClassifierHealth & {
  reachable: boolean;
  checkedAt: string;
  statusCode?: number;
  message: string;
};

const classificationSchema = z.object({
  description: z.string().trim().min(1),
  garmentType: z.string().trim().min(1).nullable().optional(),
  style: z.string().trim().min(1).nullable().optional(),
  material: z.string().trim().min(1).nullable().optional(),
  colorPalette: z.array(z.string().trim().min(1)).default([]),
  pattern: z.string().trim().min(1).nullable().optional(),
  season: z.string().trim().min(1).nullable().optional(),
  occasion: z.string().trim().min(1).nullable().optional(),
  consumerProfile: z.string().trim().min(1).nullable().optional(),
  trendNotes: z.array(z.string().trim().min(1)).default([]),
  locationContext: z.string().trim().min(1).nullable().optional(),
  confidence: z.number().min(0).max(1).optional(),
});

type ParsedClassification = z.infer<typeof classificationSchema>;
type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
} & Record<string, unknown>;

const classificationJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "description",
    "garmentType",
    "style",
    "material",
    "colorPalette",
    "pattern",
    "season",
    "occasion",
    "consumerProfile",
    "trendNotes",
    "locationContext",
    "confidence",
  ],
  properties: {
    description: { type: "string", minLength: 1 },
    garmentType: { type: ["string", "null"] },
    style: { type: ["string", "null"] },
    material: { type: ["string", "null"] },
    colorPalette: {
      type: "array",
      items: { type: "string" },
    },
    pattern: { type: ["string", "null"] },
    season: { type: ["string", "null"] },
    occasion: { type: ["string", "null"] },
    consumerProfile: { type: ["string", "null"] },
    trendNotes: {
      type: "array",
      items: { type: "string" },
    },
    locationContext: { type: ["string", "null"] },
    confidence: {
      type: "number",
      minimum: 0,
      maximum: 1,
    },
  },
} as const;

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

function buildMockClassification(input: ImageClassificationInput): ImageClassificationResult {
  const garmentType = inferGarmentType(input.originalFilename);
  const style = inferStyle(input.country);
  const locationContext =
    [input.city, input.country].filter(Boolean).join(", ") || "Field capture";

  return {
    description: `${style} ${garmentType.toLowerCase()} inspiration captured${
      input.city || input.country ? ` in ${locationContext}` : ""
    } for future fashion reference.`,
    garmentType,
    style,
    material: "Cotton",
    colorPalette: ["Earth", "Red"],
    pattern: "Textured",
    season: input.seasonHint ?? "Spring",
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

function normalizeClassification(
  parsed: ParsedClassification,
  rawModelOutput: Prisma.InputJsonValue,
): ImageClassificationResult {
  return {
    description: parsed.description,
    garmentType: parsed.garmentType ?? null,
    style: parsed.style ?? null,
    material: parsed.material ?? null,
    colorPalette: parsed.colorPalette,
    pattern: parsed.pattern ?? null,
    season: parsed.season ?? null,
    occasion: parsed.occasion ?? null,
    consumerProfile: parsed.consumerProfile ?? null,
    trendNotes: parsed.trendNotes,
    locationContext: parsed.locationContext ?? null,
    confidence: parsed.confidence ?? 0.7,
    rawModelOutput,
  };
}

function uniqueStrings(values: Array<string | null | undefined>) {
  return [...new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value)))];
}

function normalizeLabel(value?: string | null) {
  return value?.trim() ?? null;
}

function firstMatchingLabel(
  text: string,
  dictionary: Array<{ match: RegExp; value: string }>,
) {
  const normalized = text.toLowerCase();

  for (const entry of dictionary) {
    if (entry.match.test(normalized)) {
      return entry.value;
    }
  }

  return null;
}

function inferGarmentTypeFromText(text?: string | null) {
  if (!text) {
    return null;
  }

  const normalized = text.toLowerCase();

  if (normalized.includes("dress")) return "Dress";
  if (normalized.includes("shirt")) return "Shirt";
  if (normalized.includes("top")) return "Top";
  if (normalized.includes("jacket")) return "Jacket";
  if (normalized.includes("pant") || normalized.includes("trouser")) return "Trousers";
  if (normalized.includes("skirt")) return "Skirt";
  if (normalized.includes("heel") || normalized.includes("shoe")) return "Shoes";

  return null;
}

function inferStyleFromText(text?: string | null) {
  if (!text) {
    return null;
  }

  const normalized = text.toLowerCase();

  if (normalized.includes("layered")) return "Layered";
  if (normalized.includes("street")) return "Streetwear";
  if (normalized.includes("bohemian")) return "Bohemian";
  if (normalized.includes("tailored")) return "Tailored";
  if (normalized.includes("casual")) return "Casual";

  return "Contemporary";
}

function inferMaterialFromText(text?: string | null) {
  if (!text) {
    return null;
  }

  return firstMatchingLabel(text, [
    { match: /\bdenim\b|\bjean\b/, value: "Denim" },
    { match: /\bcotton\b/, value: "Cotton" },
    { match: /\blinen\b/, value: "Linen" },
    { match: /\bknit\b|\bwool\b/, value: "Wool Knit" },
    { match: /\bsatin\b|\bsilk\b/, value: "Satin/Silk" },
    { match: /\bleather\b|\bfaux leather\b/, value: "Leather" },
    { match: /\bmesh\b/, value: "Mesh" },
    { match: /\bjersey\b/, value: "Jersey" },
  ]);
}

function inferPatternFromText(text?: string | null) {
  if (!text) {
    return null;
  }

  return firstMatchingLabel(text, [
    { match: /\bstriped?\b/, value: "Striped" },
    { match: /\bfloral\b/, value: "Floral" },
    { match: /\bembroider(ed|y)\b/, value: "Embroidered" },
    { match: /\bcheck(ed)?\b|\bplaid\b/, value: "Checked" },
    { match: /\bsolid\b|\bplain\b/, value: "Solid" },
    { match: /\bgraphic\b|\bprint\b/, value: "Graphic Print" },
    { match: /\btexture(d)?\b|\btextured\b/, value: "Textured" },
  ]);
}

function inferOccasionFromText(text?: string | null) {
  if (!text) {
    return null;
  }

  const normalized = text.toLowerCase();

  if (normalized.includes("evening")) return "Evening";
  if (normalized.includes("formal")) return "Formal";
  if (normalized.includes("sport")) return "Sport";

  return "Casual";
}

function inferSeasonFromContext(text?: string | null, seasonHint?: string | null) {
  if (seasonHint) {
    return seasonHint;
  }

  if (!text) {
    return null;
  }

  const normalized = text.toLowerCase();

  if (normalized.includes("coat") || normalized.includes("layered")) return "Fall";
  if (normalized.includes("knit")) return "Winter";
  if (normalized.includes("sleeveless") || normalized.includes("dress")) return "Spring/Summer";

  return null;
}

function inferConsumerProfileFromText(text?: string | null) {
  if (!text) {
    return null;
  }

  return firstMatchingLabel(text, [
    { match: /\bmenswear\b|\bmen'?s\b/, value: "Men" },
    { match: /\bwomenswear\b|\bwomen'?s\b/, value: "Women" },
    { match: /\bkid(s|swear)?\b|\bchildren\b/, value: "Kids" },
    { match: /\bunisex\b/, value: "Unisex" },
  ]);
}

function inferColorPaletteFromText(text?: string | null) {
  if (!text) {
    return [];
  }

  const colors = [
    "Black",
    "White",
    "Red",
    "Blue",
    "Green",
    "Yellow",
    "Orange",
    "Pink",
    "Purple",
    "Brown",
    "Beige",
    "Cream",
    "Gray",
    "Olive",
    "Gold",
    "Silver",
  ];

  return colors.filter((color) => new RegExp(`\\b${color.toLowerCase()}\\b`, "i").test(text));
}

function inferTrendNotesFromText(text?: string | null) {
  if (!text) {
    return [];
  }

  const mappings = [
    { match: /\bartisan\b|\bhandcrafted\b/, value: "Artisan influence" },
    { match: /\blayered\b/, value: "Layered styling" },
    { match: /\bstreet\b/, value: "Streetwear direction" },
    { match: /\bminimal\b|\bclean lines\b/, value: "Minimal styling" },
    { match: /\bromantic\b|\bfloral\b/, value: "Romantic detailing" },
    { match: /\butility\b|\bcargo\b/, value: "Utility influence" },
    { match: /\btailored\b/, value: "Tailored silhouette" },
  ];

  return uniqueStrings(
    mappings
      .filter((mapping) => mapping.match.test(text.toLowerCase()))
      .map((mapping) => mapping.value),
  );
}

function coerceParsedClassification(
  payload: Record<string, unknown>,
  context?: Pick<ImageClassificationInput, "seasonHint" | "city" | "country" | "continent">,
): ParsedClassification {
  const garmentDetails = Array.isArray(payload.garmentDetails)
    ? payload.garmentDetails.filter(
        (item): item is Record<string, unknown> => Boolean(item) && typeof item === "object",
      )
    : [];

  const garmentTypes = uniqueStrings(
    garmentDetails.map((item) =>
      typeof item.type === "string" ? inferGarmentTypeFromText(item.type) ?? item.type : null,
    ),
  );
  const colors = uniqueStrings(
    garmentDetails.flatMap((item) => {
      const value = item.color;
      if (typeof value !== "string") {
        return [];
      }

      return value
        .split(/[,&/]| and /i)
        .map((part) => part.trim())
        .filter(Boolean);
    }),
  );
  const patterns = uniqueStrings(
    garmentDetails.map((item) => (typeof item.pattern === "string" ? item.pattern : null)),
  );
  const styleNotes = uniqueStrings(
    garmentDetails.map((item) => (typeof item.styleNotes === "string" ? item.styleNotes : null)),
  );

  const description =
    typeof payload.description === "string"
      ? payload.description
      : "Fashion inspiration image with visible garment details.";
  const descriptiveText = [
    description,
    ...garmentDetails.flatMap((item) => [
      typeof item.type === "string" ? item.type : null,
      typeof item.color === "string" ? item.color : null,
      typeof item.pattern === "string" ? item.pattern : null,
      typeof item.styleNotes === "string" ? item.styleNotes : null,
    ]),
  ]
    .filter(Boolean)
    .join(" ");

  return classificationSchema.parse({
    description,
    garmentType:
      typeof payload.garmentType === "string"
        ? normalizeLabel(payload.garmentType)
        : garmentTypes[0] ?? inferGarmentTypeFromText(descriptiveText),
    style:
      typeof payload.style === "string"
        ? normalizeLabel(payload.style)
        : inferStyleFromText(`${description} ${styleNotes.join(" ")}`),
    material:
      typeof payload.material === "string"
        ? normalizeLabel(payload.material)
        : inferMaterialFromText(descriptiveText),
    colorPalette:
      Array.isArray(payload.colorPalette) && payload.colorPalette.length > 0
        ? uniqueStrings(payload.colorPalette.map((item) => (typeof item === "string" ? item : null)))
        : uniqueStrings([...colors, ...inferColorPaletteFromText(descriptiveText)]),
    pattern:
      typeof payload.pattern === "string"
        ? normalizeLabel(payload.pattern)
        : patterns[0] ?? inferPatternFromText(descriptiveText),
    season:
      typeof payload.season === "string"
        ? normalizeLabel(payload.season)
        : inferSeasonFromContext(description, context?.seasonHint),
    occasion:
      typeof payload.occasion === "string"
        ? normalizeLabel(payload.occasion)
        : inferOccasionFromText(descriptiveText),
    consumerProfile:
      typeof payload.consumerProfile === "string"
        ? normalizeLabel(payload.consumerProfile)
        : inferConsumerProfileFromText(descriptiveText),
    trendNotes:
      Array.isArray(payload.trendNotes) && payload.trendNotes.every((item) => typeof item === "string")
        ? uniqueStrings(payload.trendNotes)
        : uniqueStrings([...styleNotes, ...inferTrendNotesFromText(descriptiveText)]),
    locationContext:
      typeof payload.locationContext === "string"
        ? normalizeLabel(payload.locationContext)
        : uniqueStrings([context?.city, context?.country, context?.continent]).join(", ") || null,
    confidence: typeof payload.confidence === "number" ? payload.confidence : 0.7,
  });
}

function extractJsonBlock(content: string) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model response did not contain a JSON object");
  }

  return content.slice(start, end + 1);
}

export function parseClassificationPayload(
  payload: unknown,
  context?: Pick<ImageClassificationInput, "seasonHint" | "city" | "country" | "continent">,
): ParsedClassification {
  if (typeof payload === "string") {
    return coerceParsedClassification(JSON.parse(extractJsonBlock(payload)), context);
  }

  if (payload && typeof payload === "object") {
    return coerceParsedClassification(payload as Record<string, unknown>, context);
  }

  return classificationSchema.parse(payload);
}

function buildPrompt(input: ImageClassificationInput) {
  return [
    "You are classifying a fashion inspiration image for a garment library.",
    "Return only the schema fields requested by the response format.",
    "Do not include originalFilename, designerName, city, country, seasonHint, notes, garmentDetails, or any extra keys.",
    "Populate all structured fashion metadata fields with your best visible inference whenever reasonably possible.",
    "Use concise normalized labels like Dress, Shirt, Top, Jacket, Trousers, Skirt, Casual, Streetwear, Layered, Cotton, Floral.",
    "For colorPalette include 1-5 visible colors. For trendNotes include short phrases.",
    "Keep description to 1-3 sentences focused on visible garment details and styling cues.",
    "Use null when a value cannot be inferred from the image and provided context.",
    "Confidence must reflect overall confidence in the structured metadata.",
    "Prefer normalized values for structured fields.",
    "Examples: garmentType=Dress, Shirt, Top, Jacket, Trousers, Skirt; material=Cotton, Denim, Linen, Mesh, Leather; pattern=Striped, Floral, Solid, Embroidered, Checked, Graphic Print; occasion=Casual, Evening, Formal, Sport; consumerProfile=Women, Men, Kids, Unisex.",
    `Known context: ${JSON.stringify({
      originalFilename: input.originalFilename,
      designerName: input.designerName ?? null,
      continent: input.continent ?? null,
      country: input.country ?? null,
      city: input.city ?? null,
      seasonHint: input.seasonHint ?? null,
      notes: input.notes ?? null,
    })}`,
  ].join("\n");
}

function getMimeType(value?: string | null) {
  if (value && value.trim().length > 0) {
    return value;
  }

  return "image/jpeg";
}

function extractChatMessageContent(response: ChatCompletionResponse) {
  const content = response.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("Model response did not contain message content");
  }

  return content;
}

function buildStructuredOutputRequest() {
  return {
    type: "json_schema",
    json_schema: {
      name: "FashionImageClassification",
      strict: true,
      schema: classificationJsonSchema,
    },
  };
}

async function probeHuggingFace(): Promise<ClassifierProbeResult> {
  const health = getClassifierHealth();

  if (!env.HF_TOKEN) {
    return {
      ...health,
      reachable: false,
      checkedAt: new Date().toISOString(),
      message: "HF_TOKEN is not configured",
    };
  }

  const response = await fetch(`${env.HF_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.HF_TOKEN}`,
    },
    body: JSON.stringify({
      model: env.HF_MULTIMODAL_MODEL,
      messages: [
        {
          role: "system",
          content: "Reply with exactly the word ok.",
        },
        {
          role: "user",
          content: "ok",
        },
      ],
      max_tokens: 5,
      temperature: 0,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    return {
      ...health,
      reachable: false,
      checkedAt: new Date().toISOString(),
      statusCode: response.status,
      message: body || "Hugging Face chat completion probe failed",
    };
  }

  return {
    ...health,
    reachable: true,
    checkedAt: new Date().toISOString(),
    statusCode: response.status,
    message: "Hugging Face chat completion is reachable",
  };
}

async function classifyWithHuggingFace(
  input: ImageClassificationInput,
): Promise<ImageClassificationResult> {
  if (!env.HF_TOKEN) {
    throw new Error("HF_TOKEN is required when AI_CLASSIFIER_MODE=huggingface");
  }

  const imageBuffer = await fs.readFile(input.imagePath);
  const base64 = imageBuffer.toString("base64");
  const mimeType = getMimeType(input.mimeType);

  const response = await fetch(`${env.HF_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.HF_TOKEN}`,
    },
    body: JSON.stringify({
      model: env.HF_MULTIMODAL_MODEL,
      messages: [
        {
          role: "system",
          content:
            "Analyze the garment image and return structured fashion metadata that matches the provided schema exactly.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: buildPrompt(input),
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
              },
            },
          ],
        },
      ],
      response_format: buildStructuredOutputRequest(),
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Hugging Face classification failed with status ${response.status}: ${errorText}`,
    );
  }

  const rawResponse = (await response.json()) as ChatCompletionResponse;
  const parsed = parseClassificationPayload(extractChatMessageContent(rawResponse), input);
  return normalizeClassification(parsed, rawResponse as Prisma.InputJsonValue);
}

export async function classifyImage(input: ImageClassificationInput): Promise<ImageClassificationResult> {
  if (env.AI_CLASSIFIER_MODE === "mock") {
    return buildMockClassification(input);
  }

  if (env.AI_CLASSIFIER_MODE === "huggingface") {
    return classifyWithHuggingFace(input);
  }

  if (env.HF_TOKEN) {
    try {
      return await classifyWithHuggingFace(input);
    } catch (error) {
      return {
        ...buildMockClassification(input),
        rawModelOutput: {
          provider: "mock-classifier",
          version: "v1",
          fallbackReason:
            error instanceof Error ? error.message : "Unknown Hugging Face classification error",
          input,
        },
      };
    }
  }

  return buildMockClassification(input);
}

export function getClassifierHealth(): ClassifierHealth {
  if (env.AI_CLASSIFIER_MODE === "huggingface") {
    return {
      mode: env.AI_CLASSIFIER_MODE,
      activeProvider: "huggingface",
      configuredModel: env.HF_MULTIMODAL_MODEL,
      hasToken: Boolean(env.HF_TOKEN),
    };
  }

  if (env.AI_CLASSIFIER_MODE === "mock") {
    return {
      mode: env.AI_CLASSIFIER_MODE,
      activeProvider: "mock",
      configuredModel: "mock-classifier",
      hasToken: false,
    };
  }

  if (env.HF_TOKEN) {
    return {
      mode: env.AI_CLASSIFIER_MODE,
      activeProvider: "huggingface",
      configuredModel: env.HF_MULTIMODAL_MODEL,
      hasToken: true,
    };
  }

  return {
    mode: env.AI_CLASSIFIER_MODE,
    activeProvider: "mock",
    configuredModel: "mock-classifier",
    hasToken: false,
  };
}

export async function probeClassifier(): Promise<ClassifierProbeResult> {
  const health = getClassifierHealth();

  if (health.activeProvider === "huggingface") {
    return probeHuggingFace();
  }

  return {
    ...health,
    reachable: true,
    checkedAt: new Date().toISOString(),
    message: "Mock classifier is active; no external provider probe needed",
  };
}
