const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const {
  createIssue,
  listIssues,
  getIssue,
  updateIssue,
  deleteIssue
} = require("../controllers/issueController");

const router = express.Router();

router.use(authenticate);

router.route("/")
  .post(createIssue)
  .get(listIssues);

router.route("/:id")
  .get(getIssue)
  .patch(updateIssue)
  .delete(deleteIssue);

module.exports = router;
