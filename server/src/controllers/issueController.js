const { randomUUID } = require("node:crypto");
const { z } = require("zod");
const issueStore = require("../utils/issueStore");
const projectStore = require("../utils/projectStore");

const createSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(5000).optional().default(""),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional().default("Medium"),
  assignee: z.string().nullable().optional().default(null),
  dueDate: z.string().datetime().nullable().optional().default(null)
});

const updateSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(["Open", "In Progress", "Review", "Done"]).optional(),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
  assignee: z.string().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional()
}).strict().refine(data => Object.keys(data).length > 0);

async function canAccessProject(projectId, userId) {
  const project = await projectStore.findById(projectId);
  return project && project.owner === userId ? project : null;
}

async function createIssue(req, res) {
  const parsed = createSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid issue details",
      errors: parsed.error.issues
    });
  }

  const project = await canAccessProject(parsed.data.projectId, req.user.id);

  if (!project) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  if (parsed.data.assignee && !project.members.includes(parsed.data.assignee)) {
    return res.status(400).json({
      success: false,
      message: "Assignee must be a project member"
    });
  }

  const now = new Date().toISOString();

  const issue = await issueStore.create({
    id: randomUUID(),
    ...parsed.data,
    project: project.id,
    reporter: req.user.id,
    status: "Open",
    createdAt: now,
    updatedAt: now
  });

  return res.status(201).json({ success: true, issue });
}

async function listIssues(req, res) {
  const { projectId } = req.query;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      message: "projectId query parameter is required"
    });
  }

  if (typeof projectId !== "string") {
    return res.status(400).json({ success: false, message: "Provide a single projectId" });
  }

  if (!await canAccessProject(projectId, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  const issues = await issueStore.findByProject(projectId);

  return res.status(200).json({ success: true, issues });
}

async function getIssue(req, res) {
  const issue = await issueStore.findById(req.params.id);

  if (!issue || !await canAccessProject(issue.project, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  return res.status(200).json({ success: true, issue });
}

async function updateIssue(req, res) {
  const parsed = updateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid issue update",
      errors: parsed.error.issues
    });
  }

  const issue = await issueStore.findById(req.params.id);

  const project = issue && await canAccessProject(issue.project, req.user.id);
  if (!project) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  if (parsed.data.assignee && !project.members.includes(parsed.data.assignee)) {
    return res.status(400).json({
      success: false,
      message: "Assignee must be a project member"
    });
  }

  const updatedIssue = await issueStore.update(issue.id, {
    ...parsed.data,
    updatedAt: new Date().toISOString()
  });

  if (!updatedIssue) {
    return res.status(404).json({ success: false, message: "Issue not found" });
  }

  return res.status(200).json({ success: true, issue: updatedIssue });
}

async function deleteIssue(req, res) {
  const issue = await issueStore.findById(req.params.id);

  if (!issue || !await canAccessProject(issue.project, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  await issueStore.delete(issue.id);

  return res.status(200).json({
    success: true,
    message: "Issue deleted successfully"
  });
}

module.exports = {
  createIssue,
  listIssues,
  getIssue,
  updateIssue,
  deleteIssue
};
