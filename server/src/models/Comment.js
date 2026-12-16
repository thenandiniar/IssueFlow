const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const commentSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  issue: { type: String, ref: "Issue", required: true },
  author: { type: String, ref: "User", required: true },
  content: { type: String, required: true, trim: true, maxlength: 2000 }
}, { timestamps: true });

module.exports = mongoose.model("Comment", commentSchema);
