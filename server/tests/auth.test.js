const request = require("supertest");
const app = require("../src/app");
const userStore = require("../src/utils/userStore");

beforeEach(() => {
  userStore.clear();
});

describe("Authentication API", () => {
  const user = {
    name: "Test User",
    email: "test@example.com",
    password: "SecurePass123"
  };

  test("registers a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe(user.email);
    expect(response.body.user.password).toBeUndefined();
  });

  test("rejects duplicate email registration", async () => {
    await request(app).post("/api/auth/register").send(user);

    const response = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(response.statusCode).toBe(409);
  });

  test("rejects an invalid password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ ...user, password: "123" });

    expect(response.statusCode).toBe(400);
  });

  test("logs in an existing user", async () => {
    await request(app).post("/api/auth/register").send(user);

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });

    expect(response.statusCode).toBe(200);
    expect(response.body.token).toBeDefined();
  });

  test("rejects an incorrect password", async () => {
    await request(app).post("/api/auth/register").send(user);

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "WrongPassword123" });

    expect(response.statusCode).toBe(401);
  });

  test("protects the profile endpoint", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.statusCode).toBe(401);
  });
});
