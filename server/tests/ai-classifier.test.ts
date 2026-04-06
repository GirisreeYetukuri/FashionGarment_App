import { parseClassificationPayload } from "../src/services/ai-classifier.js";

describe("parseClassificationPayload", () => {
  it("parses a JSON string response into structured attributes", () => {
    const result = parseClassificationPayload(`{
      "description": "A red embroidered dress photographed in a busy market.",
      "garmentType": "Dress",
      "style": "Bohemian",
      "material": "Cotton",
      "colorPalette": ["Red", "Cream"],
      "pattern": "Embroidered",
      "season": "Spring",
      "occasion": "Casual",
      "consumerProfile": "Women",
      "trendNotes": ["Artisan influence", "Handcrafted detail"],
      "locationContext": "Outdoor market",
      "confidence": 0.91
    }`);

    expect(result).toEqual(
      expect.objectContaining({
        garmentType: "Dress",
        style: "Bohemian",
        colorPalette: ["Red", "Cream"],
        confidence: 0.91,
      }),
    );
  });

  it("extracts a JSON object from wrapped text", () => {
    const result = parseClassificationPayload(`
      Here is the classification:
      {
        "description": "A lightweight jacket with sporty styling.",
        "garmentType": "Jacket",
        "style": "Sport",
        "material": null,
        "colorPalette": ["Black"],
        "pattern": null,
        "season": "Fall",
        "occasion": "Casual",
        "consumerProfile": null,
        "trendNotes": [],
        "locationContext": null,
        "confidence": 0.62
      }
    `);

    expect(result).toEqual(
      expect.objectContaining({
        garmentType: "Jacket",
        season: "Fall",
      }),
    );
  });

  it("coerces structured fields from garmentDetails when the model adds extra keys", () => {
    const result = parseClassificationPayload({
      description: "Layered market look with a yellow dress and striped shirt.",
      garmentDetails: [
        {
          type: "midi dress",
          color: "yellow, cream",
          pattern: "striped",
          styleNotes: "layered over a long sleeve top",
        },
      ],
      confidence: 0.88,
    });

    expect(result).toEqual(
      expect.objectContaining({
        garmentType: "Dress",
        style: "Layered",
        colorPalette: ["yellow", "cream"],
        pattern: "striped",
        occasion: "Casual",
        confidence: 0.88,
      }),
    );
  });
});
