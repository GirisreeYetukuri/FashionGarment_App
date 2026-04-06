import { FilterSelect } from "../../components/FilterSelect";
import { ImageCard } from "../../components/ImageCard";
import { initialSearchState, type SearchState } from "../../constants";
import type { FiltersResponse, ImageRecord } from "../../types";

type SearchTabProps = {
  filters: FiltersResponse | undefined;
  results: ImageRecord[];
  searchState: SearchState;
  onSearchStateChange: (state: SearchState) => void;
};

export function SearchTab({
  filters,
  results,
  searchState,
  onSearchStateChange,
}: SearchTabProps) {
  return (
    <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-4 rounded-[2rem] border border-black/5 bg-white p-6 shadow-panel">
        <div>
          <h2 className="text-xl font-semibold text-ink">Search and filter</h2>
          <p className="mt-2 text-sm leading-6 text-ink/65">
            Match the brief’s searchable library experience with dynamic filters from the database.
          </p>
        </div>

        <label className="space-y-2 text-sm font-medium text-ink">
          <span>Keyword</span>
          <input
            value={searchState.search}
            onChange={(event) =>
              onSearchStateChange({ ...searchState, search: event.target.value })
            }
            placeholder="embroidered neckline"
            className="w-full rounded-2xl border border-black/10 px-4 py-3"
          />
        </label>

        <FilterSelect
          label="Designer"
          value={searchState.designerName}
          options={filters?.designerName ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, designerName: value })}
        />

        <FilterSelect
          label="Continent"
          value={searchState.continent}
          options={filters?.continent ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, continent: value })}
        />

        <FilterSelect
          label="Garment type"
          value={searchState.garmentType}
          options={filters?.garmentType ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, garmentType: value })}
        />

        <FilterSelect
          label="Country"
          value={searchState.country}
          options={filters?.country ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, country: value })}
        />

        <FilterSelect
          label="City"
          value={searchState.city}
          options={filters?.city ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, city: value })}
        />

        <FilterSelect
          label="Style"
          value={searchState.style}
          options={filters?.style ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, style: value })}
        />

        <FilterSelect
          label="Material"
          value={searchState.material}
          options={filters?.material ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, material: value })}
        />

        <FilterSelect
          label="Pattern"
          value={searchState.pattern}
          options={filters?.pattern ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, pattern: value })}
        />

        <FilterSelect
          label="Season"
          value={searchState.season}
          options={filters?.season ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, season: value })}
        />

        <FilterSelect
          label="Occasion"
          value={searchState.occasion}
          options={filters?.occasion ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, occasion: value })}
        />

        <FilterSelect
          label="Consumer profile"
          value={searchState.consumerProfile}
          options={filters?.consumerProfile ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, consumerProfile: value })}
        />

        <FilterSelect
          label="Color palette"
          value={searchState.colorPalette}
          options={filters?.colorPalette ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, colorPalette: value })}
        />

        <FilterSelect
          label="Trend notes"
          value={searchState.trendNote}
          options={filters?.trendNotes ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, trendNote: value })}
        />

        <FilterSelect
          label="Year"
          value={searchState.year}
          options={(filters?.years ?? []).map(String)}
          onChange={(value) => onSearchStateChange({ ...searchState, year: value, month: "" })}
        />

        <FilterSelect
          label="Month"
          value={searchState.month}
          options={(filters?.months ?? []).map(String)}
          onChange={(value) => onSearchStateChange({ ...searchState, month: value })}
        />

        <FilterSelect
          label="User tag"
          value={searchState.tag}
          options={filters?.tags ?? []}
          onChange={(value) => onSearchStateChange({ ...searchState, tag: value })}
        />

        <button
          type="button"
          onClick={() => onSearchStateChange(initialSearchState)}
          className="rounded-full border border-black/10 px-5 py-3 text-sm font-semibold text-ink transition hover:border-clay hover:text-clay"
        >
          Clear Filters
        </button>
      </aside>

      <div className="space-y-5">
        <div className="rounded-[2rem] bg-white/80 p-5 shadow-panel">
          <p className="text-sm text-ink/65">
            Search result count: <span className="font-semibold text-ink">{results.length}</span>
          </p>
        </div>

        {results.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-black/15 bg-white/70 p-10 text-center text-sm text-ink/60">
            No matching images found for the current search and filter criteria.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {results.map((image) => (
              <ImageCard key={image.id} image={image} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
