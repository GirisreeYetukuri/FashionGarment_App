import { jest } from "@jest/globals";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { App } from "./App";
import { renderWithProviders } from "./test/test-utils";

const imageRecord = {
  id: "img-1",
  imagePath: "uploads/img-1.png",
  imageUrl: null,
  originalFilename: "dress.png",
  title: null,
  designerName: "Asha",
  source: "FIELD",
  capturedAt: "2026-04-03T00:00:00.000Z",
  seasonHint: null,
  continent: "Asia",
  country: "India",
  city: "Jaipur",
  notes: "Market inspiration",
  classificationStatus: "COMPLETED",
  createdAt: "2026-04-03T00:00:00.000Z",
  updatedAt: "2026-04-03T00:00:00.000Z",
  aiClassification: {
    id: "cls-1",
    imageId: "img-1",
    description: "Bohemian embroidered dress",
    garmentType: "Dress",
    style: "Bohemian",
    material: "Cotton",
    colorPalette: ["Red"],
    pattern: "Floral",
    season: "Spring",
    occasion: "Casual",
    consumerProfile: "Women",
    trendNotes: ["Artisan"],
    locationContext: "Outdoor market",
    confidence: 0.92,
  },
  annotations: [],
  tags: [{ id: "tag-1", name: "embroidery" }],
};

const filtersPayload = {
  data: {
    designerName: ["Asha"],
    continent: ["Asia"],
    country: ["India"],
    city: ["Jaipur"],
    seasonHint: [],
    classificationStatus: ["COMPLETED"],
    source: ["FIELD"],
    garmentType: ["Dress"],
    style: ["Bohemian"],
    material: ["Cotton"],
    pattern: ["Floral"],
    season: ["Spring"],
    occasion: ["Casual"],
    consumerProfile: ["Women"],
    colorPalette: ["Red"],
    trendNotes: ["Artisan"],
    tags: ["embroidery"],
    years: [2026],
    months: [4],
  },
};

describe("App", () => {
  beforeEach(() => {
    const fetchMock: typeof fetch = jest.fn(
      async (input: string | URL | Request, _init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url.includes("/api/filters")) {
        return {
          ok: true,
          status: 200,
          json: async () => filtersPayload,
        } as Response;
      }

      if (url.includes("/api/images")) {
        const searchValue = new URL(url).searchParams.get("search");

        const data = searchValue ? [] : [imageRecord];

        return {
          ok: true,
          status: 200,
          json: async () => ({ data }),
        } as Response;
      }

      return {
        ok: false,
        status: 404,
        json: async () => ({ message: "Not found" }),
      } as Response;
      },
    ) as typeof fetch;

    global.fetch = fetchMock;
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it("renders the upload tab by default", async () => {
    renderWithProviders(<App />);

    expect(await screen.findByText("Upload inspiration image")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload Image" })).toBeInTheDocument();
  });

  it("switches between upload, gallery, and search tabs", async () => {
    const user = userEvent.setup();

    renderWithProviders(<App />);
    await screen.findByText("Upload inspiration image");

    await user.click(screen.getByRole("button", { name: /Gallery/i }));
    expect(await screen.findByText("Image gallery")).toBeInTheDocument();
    expect(screen.getByText("Bohemian embroidered dress")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Search & Filter/i }));
    expect(await screen.findByText("Search and filter")).toBeInTheDocument();
    expect(screen.getByText(/Search result count:/i)).toBeInTheDocument();
  });

  it("applies search filters and can clear them", async () => {
    const user = userEvent.setup();

    renderWithProviders(<App />);
    await screen.findByText("Upload inspiration image");

    await user.click(screen.getByRole("button", { name: /Search & Filter/i }));

    const countrySelect = await screen.findByLabelText("Country");
    await user.selectOptions(countrySelect, "India");

    expect(await screen.findByText("Bohemian embroidered dress")).toBeInTheDocument();

    const keywordInput = screen.getByLabelText("Keyword");
    await user.clear(keywordInput);
    await user.type(keywordInput, "n");

    expect(await screen.findByText(/No matching images found/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear Filters" }));
    expect(await screen.findByText(/Search result count:/i)).toBeInTheDocument();
  });
});
