const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject
} = require("../controllers/projectController");

const router = express.Router();

router.use(authenticate);

router.route("/")
  .post(createProject)
  .get(listProjects);

router.route("/:id")
  .get(getProject)
  .patch(updateProject)
  .delete(deleteProject);

module.exports = router;
