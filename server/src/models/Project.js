const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const projectSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  key: { type: String, required: true, uppercase: true, trim: true, unique: true, maxlength: 10 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  owner: { type: String, ref: "User", required: true },
  members: [{ type: String, ref: "User" }]
}, { timestamps: true });

module.exports = mongoose.model("Project", projectSchema);
