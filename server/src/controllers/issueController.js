const { randomUUID } = require("crypto");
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

function canAccessProject(projectId, userId) {
  const project = projectStore.findById(projectId);
  return project && project.owner === userId ? project : null;
}

function createIssue(req, res) {
  const parsed = createSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid issue details",
      errors: parsed.error.issues
    });
  }

  const project = canAccessProject(parsed.data.projectId, req.user.id);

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

  const issue = {
    id: randomUUID(),
    ...parsed.data,
    project: project.id,
    reporter: req.user.id,
    status: "Open",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  issueStore.create(issue);

  return res.status(201).json({ success: true, issue });
}

function listIssues(req, res) {
  const { projectId } = req.query;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      message: "projectId query parameter is required"
    });
  }

  if (!canAccessProject(projectId, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  return res.status(200).json({
    success: true,
    issues: issueStore.findByProject(projectId)
  });
}

function getIssue(req, res) {
  const issue = issueStore.findById(req.params.id);

  if (!issue || !canAccessProject(issue.project, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  return res.status(200).json({ success: true, issue });
}

function updateIssue(req, res) {
  const issue = issueStore.findById(req.params.id);

  if (!issue || !canAccessProject(issue.project, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  const parsed = updateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid issue update",
      errors: parsed.error.issues
    });
  }

  if (parsed.data.assignee && !projectStore.findById(issue.project).members.includes(parsed.data.assignee)) {
    return res.status(400).json({
      success: false,
      message: "Assignee must be a project member"
    });
  }

  Object.assign(issue, parsed.data, {
    updatedAt: new Date().toISOString()
  });

  return res.status(200).json({ success: true, issue });
}

function deleteIssue(req, res) {
  const issue = issueStore.findById(req.params.id);

  if (!issue || !canAccessProject(issue.project, req.user.id)) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  issueStore.delete(issue.id);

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
