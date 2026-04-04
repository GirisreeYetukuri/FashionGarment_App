import { expect, test } from "@playwright/test";

const imagesPayload = {
  data: [
    {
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
    },
  ],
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

test.beforeEach(async ({ page }) => {
  await page.route("http://localhost:4000/api/filters", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(filtersPayload),
    });
  });

  await page.route("http://localhost:4000/api/images**", async (route) => {
    const url = new URL(route.request().url());
    const search = url.searchParams.get("search");

    if (search === "not-found") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [] }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(imagesPayload),
    });
  });
});

test("supports upload, gallery, and search tabs", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("Upload inspiration image")).toBeVisible();
  await expect(page.getByRole("button", { name: "Upload Image" })).toBeVisible();

  await page.getByRole("button", { name: /Gallery/i }).click();
  await expect(page.getByText("Image gallery")).toBeVisible();
  await expect(page.getByText("Bohemian embroidered dress")).toBeVisible();

  await page.getByRole("button", { name: /Search & Filter/i }).click();
  await expect(page.getByText("Search and filter")).toBeVisible();
  await page.getByLabel("Country").selectOption("India");
  await expect(page.getByText("Bohemian embroidered dress")).toBeVisible();

  await page.getByLabel("Keyword").fill("not-found");
  await expect(page.getByText("No matching images found for the current search and filter criteria.")).toBeVisible();
});
