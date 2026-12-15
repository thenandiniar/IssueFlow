const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const userStore = require("../src/utils/userStore");
const projectStore = require("../src/utils/projectStore");
const user = { id: "test-user-1", name: "Test User", email: "test@example.com" };

beforeEach(() => {
  userStore.clear();
  projectStore.clear();
  userStore.create({ ...user });
});

describe("Projects API", () => {
  const user = {
    id: "test-user-1",
    name: "Test User",
    email: "test@example.com"
  };

  const token = jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET || "local-development-secret",
    { expiresIn: "1h" }
  );

  const auth = { Authorization: `Bearer ${token}` };

  test("rejects unauthenticated project requests", async () => {
    const response = await request(app).get("/api/projects");
    expect(response.statusCode).toBe(401);
  });

  test("creates a project", async () => {
    const response = await request(app)
      .post("/api/projects")
      .set(auth)
      .send({ name: "IssueFlow", key: "if", description: "Test project" });

    expect(response.statusCode).toBe(201);
    expect(response.body.project.key).toBe("IF");
    expect(response.body.project.owner).toBe(user.id);
  });

  test("rejects duplicate project keys", async () => {
    await request(app).post("/api/projects").set(auth)
      .send({ name: "First Project", key: "DEMO" });

    const response = await request(app).post("/api/projects").set(auth)
      .send({ name: "Second Project", key: "demo" });

    expect(response.statusCode).toBe(409);
  });

  test("lists only the user's projects", async () => {
    await request(app).post("/api/projects").set(auth)
      .send({ name: "My Project", key: "MINE" });

    const response = await request(app).get("/api/projects").set(auth);

    expect(response.statusCode).toBe(200);
    expect(response.body.projects).toHaveLength(1);
  });

  test("updates a project", async () => {
    const created = await request(app).post("/api/projects").set(auth)
      .send({ name: "Old Name", key: "EDIT" });

    const response = await request(app)
      .patch(`/api/projects/${created.body.project.id}`)
      .set(auth)
      .send({ name: "New Name" });

    expect(response.statusCode).toBe(200);
    expect(response.body.project.name).toBe("New Name");
  });

  test("deletes a project", async () => {
    const created = await request(app).post("/api/projects").set(auth)
      .send({ name: "Delete Me", key: "DEL" });

    const response = await request(app)
      .delete(`/api/projects/${created.body.project.id}`)
      .set(auth);

    expect(response.statusCode).toBe(200);
    expect(projectStore.projects).toHaveLength(0);
  });

  test("prevents access to another user's project", async () => {
    const created = await request(app).post("/api/projects").set(auth)
      .send({ name: "Private Project", key: "PRIVATE" });

    userStore.create({ id: "another-user", name: "Other User", email: "other@example.com" });
    const otherToken = jwt.sign(
      { sub: "another-user", email: "other@example.com" },
      process.env.JWT_SECRET || "local-development-secret",
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get(`/api/projects/${created.body.project.id}`)
      .set({ Authorization: `Bearer ${otherToken}` });

    expect(response.statusCode).toBe(404);
  });
});


