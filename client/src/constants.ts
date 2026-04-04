export type TabKey = "upload" | "gallery" | "search";

export type SearchState = {
  search: string;
  garmentType: string;
  country: string;
  style: string;
};

export const tabs: Array<{ key: TabKey; label: string; description: string }> = [
  { key: "upload", label: "Image Upload", description: "Add inspiration imagery and context." },
  { key: "gallery", label: "Gallery", description: "Browse the visual library and AI metadata." },
  { key: "search", label: "Search & Filter", description: "Find images with text search and filters." },
];

export const initialSearchState: SearchState = {
  search: "",
  garmentType: "",
  country: "",
  style: "",
};
