require("dotenv").config({ quiet: true });

const app = require("./app");
const connectDatabase = require("./config/database");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured");
      process.exit(1);
    }
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`IssueFlow API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed. Check MongoDB configuration and connectivity.", error.name);
    process.exit(1);
  }
}

startServer();
