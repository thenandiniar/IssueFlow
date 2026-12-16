const request = require("supertest");
const app = require("../src/app");

describe("IssueFlow API health check", () => {
  test("GET /api/health returns 200", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("IssueFlow API is running");
    expect(response.body.database).toBe("disconnected");
  });

  test("Unknown routes return 404", async () => {
    const response = await request(app).get("/api/unknown");

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
