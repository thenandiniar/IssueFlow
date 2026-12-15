const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const userStore = require("../src/utils/userStore");
const projectStore = require("../src/utils/projectStore");
const issueStore = require("../src/utils/issueStore");
const commentStore = require("../src/utils/commentStore");
const activityStore = require("../src/utils/activityStore");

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
  commentStore.clear();
  activityStore.clear();
  userStore.create({ ...user });
});

async function setupIssue() {
  const projectResponse = await request(app).post("/api/projects")
    .set(auth).send({ name: "Test Project", key: "TEST" });

  const project = projectResponse.body.project;

  const issueResponse = await request(app).post("/api/issues")
    .set(auth).send({ projectId: project.id, title: "Test issue" });

  return { project, issue: issueResponse.body.issue };
}

describe("Comments and Activity API", () => {
  test("adds a comment and records activity", async () => {
    const { issue } = await setupIssue();

    const response = await request(app)
      .post(`/api/issues/${issue.id}/comments`)
      .set(auth)
      .send({ content: "I am investigating this." });

    expect(response.statusCode).toBe(201);
    expect(response.body.comment.content).toBe("I am investigating this.");
    expect(activityStore.activities).toHaveLength(1);
  });

  test("rejects empty comments", async () => {
    const { issue } = await setupIssue();

    const response = await request(app)
      .post(`/api/issues/${issue.id}/comments`)
      .set(auth)
      .send({ content: "   " });

    expect(response.statusCode).toBe(400);
  });

  test("lists comments for an issue", async () => {
    const { issue } = await setupIssue();

    await request(app).post(`/api/issues/${issue.id}/comments`)
      .set(auth).send({ content: "First comment" });

    const response = await request(app)
      .get(`/api/issues/${issue.id}/comments`)
      .set(auth);

    expect(response.statusCode).toBe(200);
    expect(response.body.comments).toHaveLength(1);
  });

  test("lists project activity", async () => {
    const { project, issue } = await setupIssue();

    await request(app).post(`/api/issues/${issue.id}/comments`)
      .set(auth).send({ content: "Activity test" });

    const response = await request(app)
      .get(`/api/projects/${project.id}/activities`)
      .set(auth);

    expect(response.statusCode).toBe(200);
    expect(response.body.activities).toHaveLength(1);
    expect(response.body.activities[0].action).toBe("comment_added");
  });

  test("rejects activity access for another user", async () => {
    const { project } = await setupIssue();

    const other = { id: "other-user", name: "Other", email: "other@example.com" };
    userStore.create(other);

    const otherToken = jwt.sign(
      { sub: other.id, email: other.email },
      process.env.JWT_SECRET || "local-development-secret",
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get(`/api/projects/${project.id}/activities`)
      .set({ Authorization: `Bearer ${otherToken}` });

    expect(response.statusCode).toBe(404);
  });
});
