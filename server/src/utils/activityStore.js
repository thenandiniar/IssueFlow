const Activity = require("../models/Activity");

const isTest = process.env.NODE_ENV === "test";
const activities = [];

function toActivity(doc) {
  if (!doc) return null;
  const activity = doc.toObject ? doc.toObject() : { ...doc };
  activity.id = activity._id || activity.id;
  delete activity._id;
  delete activity.__v;
  return activity;
}

module.exports = {
  activities,

  findByProject(projectId) {
    if (isTest) {
      return activities
        .filter(activity => activity.project === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    return Activity.find({ project: projectId })
      .sort({ createdAt: -1 })
      .then(docs => docs.map(toActivity));
  },

  create(activity) {
    if (isTest) {
      activities.push(activity);
      return activity;
    }

    return Activity.create({
      _id: activity.id,
      project: activity.project,
      issue: activity.issue,
      actor: activity.actor,
      action: activity.action,
      details: activity.details
    }).then(toActivity);
  },

  clear() {
    if (isTest) activities.length = 0;
  }
};
