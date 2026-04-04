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
  mode: "auto" | "huggingface" | "openai" | "mock";
  activeProvider: "huggingface" | "openai" | "mock";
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

function extractJsonBlock(content: string) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model response did not contain a JSON object");
  }

  return content.slice(start, end + 1);
}

export function parseClassificationPayload(payload: unknown): ParsedClassification {
  if (typeof payload === "string") {
    return classificationSchema.parse(JSON.parse(extractJsonBlock(payload)));
  }

  return classificationSchema.parse(payload);
}

function buildPrompt(input: ImageClassificationInput) {
  return [
    "You are classifying a fashion inspiration image for a garment library.",
    "Keep description to 1-3 sentences focused on visible garment details and styling cues.",
    "Use null when a value cannot be inferred from the image and provided context.",
    "Confidence must reflect overall confidence in the structured metadata.",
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

  const response = await fetch(`${env.HF_BASE_URL}/models/${encodeURIComponent(env.HF_MULTIMODAL_MODEL)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${env.HF_TOKEN}`,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    return {
      ...health,
      reachable: false,
      checkedAt: new Date().toISOString(),
      statusCode: response.status,
      message: body || "Hugging Face model probe failed",
    };
  }

  return {
    ...health,
    reachable: true,
    checkedAt: new Date().toISOString(),
    statusCode: response.status,
    message: "Hugging Face model is reachable",
  };
}

async function probeOpenAi(): Promise<ClassifierProbeResult> {
  const health = getClassifierHealth();

  if (!env.OPENAI_API_KEY) {
    return {
      ...health,
      reachable: false,
      checkedAt: new Date().toISOString(),
      message: "OPENAI_API_KEY is not configured",
    };
  }

  const response = await fetch(`${env.OPENAI_BASE_URL}/models`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
  });

  if (!response.ok) {
    const body = await response.text();
    return {
      ...health,
      reachable: false,
      checkedAt: new Date().toISOString(),
      statusCode: response.status,
      message: body || "OpenAI model probe failed",
    };
  }

  return {
    ...health,
    reachable: true,
    checkedAt: new Date().toISOString(),
    statusCode: response.status,
    message: "OpenAI API is reachable",
  };
}

async function classifyWithOpenAi(input: ImageClassificationInput): Promise<ImageClassificationResult> {
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is required when AI_CLASSIFIER_MODE=openai");
  }

  const imageBuffer = await fs.readFile(input.imagePath);
  const base64 = imageBuffer.toString("base64");
  const mimeType = getMimeType(input.mimeType);

  const response = await fetch(`${env.OPENAI_BASE_URL}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_MULTIMODAL_MODEL,
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: "Analyze the garment image and return structured fashion metadata that matches the provided schema exactly.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: buildPrompt(input),
            },
            {
              type: "input_image",
              image_url: `data:${mimeType};base64,${base64}`,
            },
          ],
        },
      ],
      text: {
        format: buildStructuredOutputRequest(),
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI classification failed with status ${response.status}: ${errorText}`);
  }

  const rawResponse = (await response.json()) as {
    output_text?: string;
  } & Record<string, unknown>;

  const parsed = parseClassificationPayload(rawResponse.output_text ?? rawResponse);
  return normalizeClassification(parsed, rawResponse as Prisma.InputJsonValue);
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
  const parsed = parseClassificationPayload(extractChatMessageContent(rawResponse));
  return normalizeClassification(parsed, rawResponse as Prisma.InputJsonValue);
}

export async function classifyImage(input: ImageClassificationInput): Promise<ImageClassificationResult> {
  if (env.AI_CLASSIFIER_MODE === "mock") {
    return buildMockClassification(input);
  }

  if (env.AI_CLASSIFIER_MODE === "huggingface") {
    return classifyWithHuggingFace(input);
  }

  if (env.AI_CLASSIFIER_MODE === "openai") {
    return classifyWithOpenAi(input);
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

  if (env.OPENAI_API_KEY) {
    try {
      return await classifyWithOpenAi(input);
    } catch (error) {
      return {
        ...buildMockClassification(input),
        rawModelOutput: {
          provider: "mock-classifier",
          version: "v1",
          fallbackReason: error instanceof Error ? error.message : "Unknown OpenAI classification error",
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

  if (env.AI_CLASSIFIER_MODE === "openai") {
    return {
      mode: env.AI_CLASSIFIER_MODE,
      activeProvider: "openai",
      configuredModel: env.OPENAI_MULTIMODAL_MODEL,
      hasToken: Boolean(env.OPENAI_API_KEY),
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

  if (env.OPENAI_API_KEY) {
    return {
      mode: env.AI_CLASSIFIER_MODE,
      activeProvider: "openai",
      configuredModel: env.OPENAI_MULTIMODAL_MODEL,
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

  if (health.activeProvider === "openai") {
    return probeOpenAi();
  }

  return {
    ...health,
    reachable: true,
    checkedAt: new Date().toISOString(),
    message: "Mock classifier is active; no external provider probe needed",
  };
}
