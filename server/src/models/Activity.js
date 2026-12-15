const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  issue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Issue",
    default: null
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  action: {
    type: String,
    required: true,
    trim: true
  },
  details: {
    type: String,
    default: ""
  }
}, { timestamps: true });

module.exports = mongoose.model("Activity", activitySchema);
