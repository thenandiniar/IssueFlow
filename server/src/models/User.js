const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");

const userSchema = new mongoose.Schema({
  _id: { type: String, default: randomUUID },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  avatar: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
