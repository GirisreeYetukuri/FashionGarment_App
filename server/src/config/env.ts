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
});

export const env = envSchema.parse(process.env);
