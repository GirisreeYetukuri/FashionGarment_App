export type ClassificationStatus = "PENDING" | "COMPLETED" | "FAILED";
export type ImageSource = "FIELD" | "DATASET" | "MANUAL";

export type Tag = {
  id: string;
  name: string;
};

export type Annotation = {
  id: string;
  imageId: string;
  note: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AiClassification = {
  id: string;
  imageId: string;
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
  confidence: number | null;
};

export type ImageRecord = {
  id: string;
  imagePath: string;
  imageUrl: string | null;
  originalFilename: string;
  title: string | null;
  designerName: string | null;
  source: ImageSource;
  capturedAt: string | null;
  seasonHint: string | null;
  continent: string | null;
  country: string | null;
  city: string | null;
  notes: string | null;
  classificationStatus: ClassificationStatus;
  createdAt: string;
  updatedAt: string;
  aiClassification: AiClassification | null;
  annotations: Annotation[];
  tags: Tag[];
};

export type FiltersResponse = {
  designerName: string[];
  continent: string[];
  country: string[];
  city: string[];
  seasonHint: string[];
  classificationStatus: ClassificationStatus[];
  source: ImageSource[];
  garmentType: string[];
  style: string[];
  material: string[];
  pattern: string[];
  season: string[];
  occasion: string[];
  consumerProfile: string[];
  colorPalette: string[];
  trendNotes: string[];
  tags: string[];
  years: number[];
  months: number[];
};
