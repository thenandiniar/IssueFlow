const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const issueSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 5000, default: "" },
  project: { type: String, ref: "Project", required: true },
  reporter: { type: String, ref: "User", required: true },
  assignee: { type: String, ref: "User", default: null },
  status: { type: String, enum: ["Open", "In Progress", "Review", "Done"], default: "Open" },
  priority: { type: String, enum: ["Low", "Medium", "High", "Critical"], default: "Medium" },
  dueDate: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model("Issue", issueSchema);
