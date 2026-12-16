const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const activitySchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  project: { type: String, ref: "Project", required: true },
  issue: { type: String, ref: "Issue", default: null },
  actor: { type: String, ref: "User", required: true },
  action: { type: String, required: true, trim: true },
  details: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Activity", activitySchema);
