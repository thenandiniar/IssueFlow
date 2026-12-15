const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const {
  addComment,
  listComments,
  listActivities
} = require("../controllers/collaborationController");

const router = express.Router();

router.route("/issues/:issueId/comments")
  .post(authenticate, addComment)
  .get(authenticate, listComments);

router.get(
  "/projects/:projectId/activities",
  authenticate,
  listActivities
);

module.exports = router;
