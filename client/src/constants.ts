export type TabKey = "upload" | "gallery" | "search";

export type SearchState = {
  search: string;
  designerName: string;
  continent: string;
  city: string;
  garmentType: string;
  country: string;
  style: string;
  material: string;
  pattern: string;
  season: string;
  occasion: string;
  consumerProfile: string;
  colorPalette: string;
  trendNote: string;
  year: string;
  month: string;
  tag: string;
};

export const tabs: Array<{ key: TabKey; label: string; description: string }> = [
  { key: "upload", label: "Image Upload", description: "Add inspiration imagery and context." },
  { key: "gallery", label: "Gallery", description: "Browse the visual library and AI metadata." },
  { key: "search", label: "Search & Filter", description: "Find images with text search and filters." },
];

export const initialSearchState: SearchState = {
  search: "",
  designerName: "",
  continent: "",
  city: "",
  garmentType: "",
  country: "",
  style: "",
  material: "",
  pattern: "",
  season: "",
  occasion: "",
  consumerProfile: "",
  colorPalette: "",
  trendNote: "",
  year: "",
  month: "",
  tag: "",
};
