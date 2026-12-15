const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const userStore = require("../src/utils/userStore");
const projectStore = require("../src/utils/projectStore");
const issueStore = require("../src/utils/issueStore");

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

beforeEach(() => {
  userStore.clear();
  projectStore.clear();
  issueStore.clear();
  userStore.create({ ...user });
});

async function createProject() {
  const response = await request(app)
    .post("/api/projects")
    .set(auth)
    .send({ name: "Test Project", key: "TEST" });
  return response.body.project;
}

describe("Issues API", () => {
  test("creates an issue in a project", async () => {
    const project = await createProject();

    const response = await request(app)
      .post("/api/issues")
      .set(auth)
      .send({ projectId: project.id, title: "Fix login bug" });

    expect(response.statusCode).toBe(201);
    expect(response.body.issue.status).toBe("Open");
    expect(response.body.issue.priority).toBe("Medium");
  });

  test("rejects an invalid issue", async () => {
    const project = await createProject();

    const response = await request(app)
      .post("/api/issues")
      .set(auth)
      .send({ projectId: project.id, title: "AB" });

    expect(response.statusCode).toBe(400);
  });

  test("lists issues for a project", async () => {
    const project = await createProject();

    await request(app).post("/api/issues").set(auth)
      .send({ projectId: project.id, title: "Fix login bug" });

    const response = await request(app)
      .get(`/api/issues?projectId=${project.id}`)
      .set(auth);

    expect(response.statusCode).toBe(200);
    expect(response.body.issues).toHaveLength(1);
  });

  test("updates issue status and priority", async () => {
    const project = await createProject();

    const created = await request(app).post("/api/issues").set(auth)
      .send({ projectId: project.id, title: "Fix login bug" });

    const response = await request(app)
      .patch(`/api/issues/${created.body.issue.id}`)
      .set(auth)
      .send({ status: "In Progress", priority: "High" });

    expect(response.statusCode).toBe(200);
    expect(response.body.issue.status).toBe("In Progress");
    expect(response.body.issue.priority).toBe("High");
  });

  test("rejects invalid status values", async () => {
    const project = await createProject();

    const created = await request(app).post("/api/issues").set(auth)
      .send({ projectId: project.id, title: "Fix login bug" });

    const response = await request(app)
      .patch(`/api/issues/${created.body.issue.id}`)
      .set(auth)
      .send({ status: "Blocked" });

    expect(response.statusCode).toBe(400);
  });

  test("deletes an issue", async () => {
    const project = await createProject();

    const created = await request(app).post("/api/issues").set(auth)
      .send({ projectId: project.id, title: "Fix login bug" });

    const response = await request(app)
      .delete(`/api/issues/${created.body.issue.id}`)
      .set(auth);

    expect(response.statusCode).toBe(200);
    expect(issueStore.issues).toHaveLength(0);
  });

  test("prevents access to another user's project issues", async () => {
    const project = await createProject();

    const otherUser = {
      id: "another-user",
      name: "Other User",
      email: "other@example.com"
    };
    userStore.create(otherUser);

    const otherToken = jwt.sign(
      { sub: otherUser.id, email: otherUser.email },
      process.env.JWT_SECRET || "local-development-secret",
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get(`/api/issues?projectId=${project.id}`)
      .set({ Authorization: `Bearer ${otherToken}` });

    expect(response.statusCode).toBe(404);
  });
});
