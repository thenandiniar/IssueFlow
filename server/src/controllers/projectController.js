const { randomUUID } = require("crypto");
const { z } = require("zod");
const projectStore = require("../utils/projectStore");

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  key: z.string().trim().min(2).max(10)
    .regex(/^[a-zA-Z0-9]+$/)
    .transform(value => value.toUpperCase()),
  description: z.string().trim().max(1000).optional().default("")
});

const updateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1000).optional()
}).strict().refine(data => Object.keys(data).length > 0);

function createProject(req, res) {
  const parsed = createSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid project details",
      errors: parsed.error.issues
    });
  }

  const duplicate = projectStore.projects.some(
    project => project.key === parsed.data.key
  );

  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: "Project key already exists"
    });
  }

  const project = {
    id: randomUUID(),
    ...parsed.data,
    owner: req.user.id,
    members: [req.user.id],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  projectStore.create(project);

  return res.status(201).json({
    success: true,
    project
  });
}

function listProjects(req, res) {
  return res.status(200).json({
    success: true,
    projects: projectStore.findByOwner(req.user.id)
  });
}

function getProject(req, res) {
  const project = projectStore.findById(req.params.id);

  if (!project || project.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  return res.status(200).json({ success: true, project });
}

function updateProject(req, res) {
  const project = projectStore.findById(req.params.id);

  if (!project || project.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  const parsed = updateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid project details",
      errors: parsed.error.issues
    });
  }

  Object.assign(project, parsed.data, {
    updatedAt: new Date().toISOString()
  });

  return res.status(200).json({ success: true, project });
}

function deleteProject(req, res) {
  const project = projectStore.findById(req.params.id);

  if (!project || project.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  projectStore.delete(project.id);

  return res.status(200).json({
    success: true,
    message: "Project deleted successfully"
  });
}

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject
};
