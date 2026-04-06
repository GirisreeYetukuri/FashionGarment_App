import { jest } from "@jest/globals";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ImageCard } from "./ImageCard";
import { renderWithProviders } from "../test/test-utils";
import type { ImageRecord } from "../types";

const imageRecord: ImageRecord = {
  id: "img-1",
  imagePath: "/tmp/image.png",
  imageUrl: null,
  originalFilename: "dress.png",
  title: "Market Dress",
  designerName: "Asha",
  source: "FIELD",
  capturedAt: "2026-04-03T00:00:00.000Z",
  seasonHint: "Spring",
  continent: "Asia",
  country: "India",
  city: "Jaipur",
  notes: "Focus on artisan trims.",
  classificationStatus: "COMPLETED",
  createdAt: "2026-04-03T00:00:00.000Z",
  updatedAt: "2026-04-03T00:00:00.000Z",
  aiClassification: {
    id: "cls-1",
    imageId: "img-1",
    description: "Bohemian embroidered dress with warm earthy colors.",
    garmentType: "Dress",
    style: "Bohemian",
    material: "Cotton",
    colorPalette: ["Red", "Cream"],
    pattern: "Floral",
    season: "Spring",
    occasion: "Casual",
    consumerProfile: "Women",
    trendNotes: ["Artisan influence", "Handcrafted detail"],
    locationContext: "Outdoor market",
    confidence: 0.92,
  },
  annotations: [
    {
      id: "ann-1",
      imageId: "img-1",
      note: "Explore border trims for next season.",
      createdBy: "Designer A",
      createdAt: "2026-04-03T00:00:00.000Z",
      updatedAt: "2026-04-03T00:00:00.000Z",
    },
  ],
  tags: [{ id: "tag-1", name: "embroidery" }],
};

describe("ImageCard", () => {
  beforeEach(() => {
    global.fetch = jest.fn(async () => {
      return {
        ok: true,
        status: 201,
        json: async () => ({
          data: {
            id: "ann-2",
            imageId: "img-1",
            note: "Try neckline variations.",
            createdBy: "Designer B",
            createdAt: "2026-04-03T00:00:00.000Z",
            updatedAt: "2026-04-03T00:00:00.000Z",
          },
        }),
      } as Response;
    }) as typeof fetch;
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it("shows expanded AI metadata inside the disclosure", async () => {
    const user = userEvent.setup();

    renderWithProviders(<ImageCard image={imageRecord} />);

    await user.click(screen.getByText(/AI Metadata/i));

    expect(screen.getByText("Color Palette")).toBeInTheDocument();
    expect(screen.getByText("Red, Cream")).toBeInTheDocument();
    expect(screen.getByText("Trend Notes")).toBeInTheDocument();
    expect(screen.getByText("Artisan influence, Handcrafted detail")).toBeInTheDocument();
    expect(screen.getByText("Outdoor market")).toBeInTheDocument();
  });

  it("submits a designer annotation", async () => {
    const user = userEvent.setup();

    renderWithProviders(<ImageCard image={imageRecord} />);

    await user.click(screen.getByText(/Designer Annotations/i));
    await user.type(screen.getByPlaceholderText("Designer name (optional)"), "Designer B");
    await user.type(
      screen.getByPlaceholderText("Add your observation, styling cue, or design note."),
      "Try neckline variations.",
    );
    await user.click(screen.getByRole("button", { name: "Add Designer Note" }));

    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:4000/api/images/img-1/annotations",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });
});
