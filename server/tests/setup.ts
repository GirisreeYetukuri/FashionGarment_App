import fs from "node:fs/promises";

import { prisma } from "../src/lib/prisma.js";

const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";

beforeEach(async () => {
  await prisma.imageTag.deleteMany();
  await prisma.annotation.deleteMany();
  await prisma.aiClassification.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.image.deleteMany();
});

afterEach(async () => {
  await fs.rm(uploadDir, { recursive: true, force: true });
});

afterAll(async () => {
  await prisma.$disconnect();
});
