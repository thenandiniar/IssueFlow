const { randomUUID } = require("node:crypto");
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

async function createProject(req, res) {
  const parsed = createSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid project details",
      errors: parsed.error.issues
    });
  }

  try {
    if (await projectStore.existsByKey(parsed.data.key)) {
      return res.status(409).json({
        success: false,
        message: "Project key already exists"
      });
    }

    const now = new Date().toISOString();
    const project = await projectStore.create({
      id: randomUUID(),
      ...parsed.data,
      owner: req.user.id,
      members: [req.user.id],
      createdAt: now,
      updatedAt: now
    });

    return res.status(201).json({ success: true, project });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Project key already exists"
      });
    }
    throw error;
  }
}

async function listProjects(req, res) {
  const projects = await projectStore.findByOwner(req.user.id);
  return res.status(200).json({ success: true, projects });
}

async function getProject(req, res) {
  const project = await projectStore.findById(req.params.id);

  if (!project || project.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  return res.status(200).json({ success: true, project });
}

async function updateProject(req, res) {
  const parsed = updateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid project details",
      errors: parsed.error.issues
    });
  }

  const existing = await projectStore.findById(req.params.id);

  if (!existing || existing.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  const project = await projectStore.update(req.params.id, {
    ...parsed.data,
    updatedAt: new Date().toISOString()
  });

  if (!project) {
    return res.status(404).json({ success: false, message: "Project not found" });
  }

  return res.status(200).json({ success: true, project });
}

async function deleteProject(req, res) {
  const project = await projectStore.findById(req.params.id);

  if (!project || project.owner !== req.user.id) {
    return res.status(404).json({
      success: false,
      message: "Project not found"
    });
  }

  await projectStore.delete(project.id);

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
