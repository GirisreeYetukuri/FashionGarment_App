import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  UPLOAD_DIR: z
    .string()
    .default("uploads")
    .transform((value) => path.resolve(process.cwd(), value)),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(10),
  AI_CLASSIFIER_MODE: z.enum(["auto", "huggingface", "openai", "mock"]).default("auto"),
  HF_TOKEN: z.string().min(1).optional(),
  HF_BASE_URL: z.string().url().default("https://router.huggingface.co/v1"),
  HF_MULTIMODAL_MODEL: z.string().default("Qwen/Qwen2.5-VL-7B-Instruct"),
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  OPENAI_MULTIMODAL_MODEL: z.string().default("gpt-4.1-mini"),
});

export const env = envSchema.parse(process.env);
