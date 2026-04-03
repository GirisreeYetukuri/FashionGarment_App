-- CreateEnum
CREATE TYPE "ImageSource" AS ENUM ('FIELD', 'DATASET', 'MANUAL');

-- CreateEnum
CREATE TYPE "ClassificationStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "Image" (
    "id" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "imageUrl" TEXT,
    "originalFilename" TEXT NOT NULL,
    "title" TEXT,
    "designerName" TEXT,
    "source" "ImageSource" NOT NULL DEFAULT 'FIELD',
    "capturedAt" TIMESTAMP(3),
    "seasonHint" TEXT,
    "continent" TEXT,
    "country" TEXT,
    "city" TEXT,
    "notes" TEXT,
    "classificationStatus" "ClassificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiClassification" (
    "id" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "garmentType" TEXT,
    "style" TEXT,
    "material" TEXT,
    "colorPalette" TEXT[],
    "pattern" TEXT,
    "season" TEXT,
    "occasion" TEXT,
    "consumerProfile" TEXT,
    "trendNotes" TEXT[],
    "locationContext" TEXT,
    "confidence" DOUBLE PRECISION,
    "rawModelOutput" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiClassification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Annotation" (
    "id" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Annotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImageTag" (
    "imageId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImageTag_pkey" PRIMARY KEY ("imageId","tagId")
);

-- CreateIndex
CREATE INDEX "Image_designerName_idx" ON "Image"("designerName");

-- CreateIndex
CREATE INDEX "Image_country_city_idx" ON "Image"("country", "city");

-- CreateIndex
CREATE INDEX "Image_capturedAt_idx" ON "Image"("capturedAt");

-- CreateIndex
CREATE INDEX "Image_classificationStatus_idx" ON "Image"("classificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "AiClassification_imageId_key" ON "AiClassification"("imageId");

-- CreateIndex
CREATE INDEX "AiClassification_garmentType_idx" ON "AiClassification"("garmentType");

-- CreateIndex
CREATE INDEX "AiClassification_style_idx" ON "AiClassification"("style");

-- CreateIndex
CREATE INDEX "AiClassification_material_idx" ON "AiClassification"("material");

-- CreateIndex
CREATE INDEX "AiClassification_season_idx" ON "AiClassification"("season");

-- CreateIndex
CREATE INDEX "AiClassification_occasion_idx" ON "AiClassification"("occasion");

-- CreateIndex
CREATE INDEX "Annotation_imageId_idx" ON "Annotation"("imageId");

-- CreateIndex
CREATE INDEX "Annotation_createdBy_idx" ON "Annotation"("createdBy");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_name_key" ON "Tag"("name");

-- CreateIndex
CREATE INDEX "ImageTag_tagId_idx" ON "ImageTag"("tagId");

-- AddForeignKey
ALTER TABLE "AiClassification" ADD CONSTRAINT "AiClassification_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Annotation" ADD CONSTRAINT "Annotation_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageTag" ADD CONSTRAINT "ImageTag_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageTag" ADD CONSTRAINT "ImageTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
