import request from "supertest";

import { app } from "../src/app.js";

describe("health routes", () => {
  it("returns API and database health", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        status: "ok",
        database: "connected",
        classifier: expect.objectContaining({
          mode: expect.any(String),
          activeProvider: expect.any(String),
          configuredModel: expect.any(String),
          hasToken: expect.any(Boolean),
        }),
      }),
    );
    expect(typeof response.body.timestamp).toBe("string");
  });
});
