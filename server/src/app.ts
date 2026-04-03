import path from "node:path";

import cors from "cors";
import express from "express";

import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { annotationsRouter } from "./routes/annotations.routes.js";
import { filtersRouter } from "./routes/filters.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { imagesRouter } from "./routes/images.routes.js";
import { tagsRouter } from "./routes/tags.routes.js";

export const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
  }),
);
app.use(express.json());
app.use("/uploads", express.static(path.resolve(env.UPLOAD_DIR)));

app.get("/", (_req, res) => {
  res.json({
    name: "Fashion Garment API",
    status: "running",
  });
});

app.use("/api/health", healthRouter);
app.use("/api/images", imagesRouter);
app.use("/api/filters", filtersRouter);
app.use("/api/tags", tagsRouter);
app.use("/api/annotations", annotationsRouter);

app.use(notFoundHandler);
app.use(errorHandler);
