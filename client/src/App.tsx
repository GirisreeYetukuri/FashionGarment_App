import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Header } from "./components/Header";
import { StatusPanel } from "./components/StatusPanel";
import { TabNavigation } from "./components/TabNavigation";
import { initialSearchState, type SearchState, type TabKey } from "./constants";
import { GalleryTab } from "./features/gallery/GalleryTab";
import { SearchTab } from "./features/search/SearchTab";
import { UploadTab } from "./features/upload/UploadTab";
import { fetchFilters, fetchImages } from "./lib/api";

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("upload");
  const [searchState, setSearchState] = useState<SearchState>(initialSearchState);

  const galleryQuery = useQuery({
    queryKey: ["images", "gallery"],
    queryFn: () => fetchImages(),
    refetchInterval: (query) =>
      query.state.data?.some((image) => image.classificationStatus === "PENDING") ? 3000 : false,
  });

  const filtersQuery = useQuery({
    queryKey: ["filters"],
    queryFn: fetchFilters,
    refetchInterval: 5000,
  });

  const searchQuery = useQuery({
    queryKey: ["images", "search", searchState],
    queryFn: () =>
      fetchImages(
        Object.entries(searchState).reduce<Record<string, string>>((acc, [key, value]) => {
          if (value) {
            acc[key] = value;
          }
          return acc;
        }, {}),
      ),
    refetchInterval: (query) =>
      query.state.data?.some((image) => image.classificationStatus === "PENDING") ? 3000 : false,
  });

  let currentContent;

  if (activeTab === "upload") {
    currentContent = <UploadTab />;
  } else if (activeTab === "gallery") {
    currentContent = <GalleryTab images={galleryQuery.data ?? []} />;
  } else {
    currentContent = (
      <SearchTab
        filters={filtersQuery.data}
        results={searchQuery.data ?? []}
        searchState={searchState}
        onSearchStateChange={setSearchState}
      />
    );
  }

  const isLoading = galleryQuery.isLoading || filtersQuery.isLoading || searchQuery.isLoading;
  const errorMessage =
    (galleryQuery.error as Error | undefined)?.message ||
    (filtersQuery.error as Error | undefined)?.message ||
    (searchQuery.error as Error | undefined)?.message;

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(217,143,92,0.24),_transparent_30%),linear-gradient(180deg,_#f7f0e7_0%,_#efe3d5_100%)] text-ink">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        <Header />
        <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

        <main className="mt-8 flex-1">
          {isLoading ? (
            <StatusPanel state="loading" />
          ) : errorMessage ? (
            <StatusPanel state="error" message={errorMessage} />
          ) : (
            currentContent
          )}
        </main>
      </div>
    </div>
  );
}
