import request from "supertest";

import { app } from "../src/app.js";

describe("image API e2e", () => {
  it("supports upload, classification, annotations, filters, and search", async () => {
    const uploadResponse = await request(app)
      .post("/api/images")
      .field("title", "Market Dress")
      .field("designerName", "Asha")
      .field("source", "FIELD")
      .field("capturedAt", "2026-04-03T00:00:00.000Z")
      .field("continent", "Asia")
      .field("country", "India")
      .field("city", "Jaipur")
      .field("seasonHint", "Spring")
      .field("notes", "Hand embroidery and artisan trims")
      .field("tags", "embroidery,market")
      .attach("image", Buffer.from("fake-image"), {
        filename: "dress.png",
        contentType: "image/png",
      });

    expect(uploadResponse.status).toBe(201);
    expect(uploadResponse.body.data).toEqual(
      expect.objectContaining({
        title: "Market Dress",
        designerName: "Asha",
        continent: "Asia",
        country: "India",
        city: "Jaipur",
      }),
    );
    expect(uploadResponse.body.data.tags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "embroidery" }),
        expect.objectContaining({ name: "market" }),
      ]),
    );

    const imageId = uploadResponse.body.data.id as string;

    const classificationResponse = await request(app)
      .post(`/api/images/${imageId}/classification`)
      .send({
        description: "An embroidered dress photographed in a Jaipur artisan market.",
        garmentType: "Dress",
        style: "Bohemian",
        material: "Cotton",
        colorPalette: ["Red", "Cream"],
        pattern: "Floral",
        season: "Spring",
        occasion: "Casual",
        consumerProfile: "Women",
        trendNotes: ["Artisan", "Handcrafted"],
        locationContext: "Outdoor market",
        confidence: 0.91,
        rawModelOutput: {
          source: "mock-model",
        },
        status: "COMPLETED",
      });

    expect(classificationResponse.status).toBe(201);
    expect(classificationResponse.body.data).toEqual(
      expect.objectContaining({
        imageId,
        garmentType: "Dress",
        style: "Bohemian",
      }),
    );

    const annotationResponse = await request(app)
      .post(`/api/images/${imageId}/annotations`)
      .send({
        note: "Focus on neckline embroidery for next season.",
        createdBy: "Designer A",
      });

    expect(annotationResponse.status).toBe(201);
    expect(annotationResponse.body.data).toEqual(
      expect.objectContaining({
        imageId,
        createdBy: "Designer A",
      }),
    );
    const annotationId = annotationResponse.body.data.id as string;

    const updateAnnotationResponse = await request(app)
      .patch(`/api/annotations/${annotationId}`)
      .send({
        note: "Focus on neckline embroidery and border trims.",
        createdBy: "Designer B",
      });

    expect(updateAnnotationResponse.status).toBe(200);
    expect(updateAnnotationResponse.body.data).toEqual(
      expect.objectContaining({
        id: annotationId,
        note: "Focus on neckline embroidery and border trims.",
        createdBy: "Designer B",
      }),
    );

    const createTagResponse = await request(app)
      .post("/api/tags")
      .send({
        name: "resort",
      });

    expect(createTagResponse.status).toBe(201);
    expect(createTagResponse.body.data).toEqual(
      expect.objectContaining({
        name: "resort",
      }),
    );

    const attachTagsResponse = await request(app)
      .post(`/api/images/${imageId}/tags`)
      .send({
        tags: ["resort", "holiday"],
      });

    expect(attachTagsResponse.status).toBe(201);
    expect(attachTagsResponse.body.data.tags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "embroidery" }),
        expect.objectContaining({ name: "market" }),
        expect.objectContaining({ name: "resort" }),
        expect.objectContaining({ name: "holiday" }),
      ]),
    );

    const tagsResponse = await request(app).get("/api/tags");

    expect(tagsResponse.status).toBe(200);
    expect(tagsResponse.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "holiday" }),
        expect.objectContaining({ name: "market" }),
        expect.objectContaining({ name: "resort" }),
      ]),
    );

    const filtersResponse = await request(app).get("/api/filters");

    expect(filtersResponse.status).toBe(200);
    expect(filtersResponse.body.data).toEqual(
      expect.objectContaining({
        garmentType: expect.arrayContaining(["Dress"]),
        style: expect.arrayContaining(["Bohemian"]),
        country: expect.arrayContaining(["India"]),
        tags: expect.arrayContaining(["embroidery", "holiday", "market", "resort"]),
        years: expect.arrayContaining([2026]),
      }),
    );

    const paletteFilterResponse = await request(app)
      .get("/api/images")
      .query({
        colorPalette: "Red",
        trendNote: "Handcrafted",
      });

    expect(paletteFilterResponse.status).toBe(200);
    expect(paletteFilterResponse.body.data).toHaveLength(1);

    const timeFilterResponse = await request(app)
      .get("/api/images")
      .query({
        year: 2026,
        month: 4,
      });

    expect(timeFilterResponse.status).toBe(200);
    expect(timeFilterResponse.body.data).toHaveLength(1);

    const searchResponse = await request(app)
      .get("/api/images")
      .query({
        garmentType: "Dress",
        country: "India",
        search: "neckline embroidery",
      });

    expect(searchResponse.status).toBe(200);
    expect(searchResponse.body.data).toHaveLength(1);
    expect(searchResponse.body.data[0]).toEqual(
      expect.objectContaining({
        id: imageId,
        classificationStatus: "COMPLETED",
      }),
    );

    const detailResponse = await request(app).get(`/api/images/${imageId}`);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.data.aiClassification).toEqual(
      expect.objectContaining({
        garmentType: "Dress",
        occasion: "Casual",
      }),
    );
    expect(detailResponse.body.data.annotations).toHaveLength(1);
    expect(detailResponse.body.data.annotations[0]).toEqual(
      expect.objectContaining({
        id: annotationId,
        createdBy: "Designer B",
      }),
    );

    const deleteAnnotationResponse = await request(app).delete(
      `/api/annotations/${annotationId}`,
    );

    expect(deleteAnnotationResponse.status).toBe(204);

    const annotationsResponse = await request(app).get(`/api/images/${imageId}/annotations`);

    expect(annotationsResponse.status).toBe(200);
    expect(annotationsResponse.body.data).toHaveLength(0);
  });

  it("returns validation errors for invalid requests", async () => {
    const response = await request(app)
      .post("/api/images")
      .field("title", "No File Image");

    expect(response.status).toBe(400);
    expect(response.body).toEqual(
      expect.objectContaining({
        message: "Image file is required",
      }),
    );
  });

  it("rejects month filters without a year", async () => {
    const response = await request(app).get("/api/images").query({ month: 4 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
  });
});
