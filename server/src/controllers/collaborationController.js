const { randomUUID } = require("node:crypto");
const { z } = require("zod");
const commentStore = require("../utils/commentStore");
const activityStore = require("../utils/activityStore");
const issueStore = require("../utils/issueStore");
const projectStore = require("../utils/projectStore");

const commentSchema = z.object({
  content: z.string().trim().min(1).max(2000)
});

async function recordActivity(projectId, issueId, actor, action, details = "") {
  return activityStore.create({
    id: randomUUID(),
    project: projectId,
    issue: issueId,
    actor,
    action,
    details,
    createdAt: new Date().toISOString()
  });
}

async function findAccessibleIssue(issueId, userId) {
  const issue = await issueStore.findById(issueId);
  if (!issue) return null;

  const project = await projectStore.findById(issue.project);

  if (!project || project.owner !== userId) return null;

  return issue;
}

async function addComment(req, res) {
  const parsed = commentSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Comment cannot be empty or exceed 2000 characters"
    });
  }

  const issue = await findAccessibleIssue(req.params.issueId, req.user.id);

  if (!issue) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  const comment = await commentStore.create({
    id: randomUUID(),
    issue: issue.id,
    author: req.user.id,
    content: parsed.data.content,
    createdAt: new Date().toISOString()
  });

  await recordActivity(
    issue.project,
    issue.id,
    req.user.id,
    "comment_added"
  );

  return res.status(201).json({ success: true, comment });
}

async function listComments(req, res) {
  const issue = await findAccessibleIssue(req.params.issueId, req.user.id);

  if (!issue) {
    return res.status(404).json({
      success: false,
      message: "Issue not found"
    });
  }

  const comments = await commentStore.findByIssue(issue.id);

  return res.status(200).json({ success: true, comments });
}

async function listActivities(req, res) {
  const project = await projectStore.findById(req.params.projectId);

  if (!project || project.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  const activities = await activityStore.findByProject(project.id);

  return res.status(200).json({ success: true, activities });
}

module.exports = {
  addComment,
  listComments,
  listActivities,
  recordActivity
};
