import { ZodError, type ZodTypeAny, z } from "zod";

import { HttpError } from "./http-error.js";

export function validateWithSchema<TSchema extends ZodTypeAny>(
  schema: TSchema,
  payload: unknown,
): z.infer<TSchema> {
  try {
    return schema.parse(payload);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new HttpError(400, "Validation failed", error.flatten());
    }

    throw error;
  }
}
