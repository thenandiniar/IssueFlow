require("dotenv").config();

const app = require("./app");

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`IssueFlow API running at http://localhost:${PORT}`);
});

module.exports = server;
