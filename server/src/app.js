
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { rateLimit } = require("express-rate-limit");

const app = express();

// Security and middleware
app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

// API rate limiting
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false
}));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "IssueFlow API is running",
    database: mongoose.STATES[mongoose.connection.readyState] || "unknown"
  });
});

// API routes — each mounted exactly once
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/projects", require("./routes/projectRoutes"));
app.use("/api/issues", require("./routes/issueRoutes"));
app.use("/api", require("./routes/collaborationRoutes"));

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Global error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) console.error("API request failed:", err.name);

  res.status(status).json({
    success: false,
    message: status === 400 ? "Invalid request body"
      : status === 413 ? "Request body too large" : "Internal server error"
  });
});

module.exports = app;
