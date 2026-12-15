const activities = [];

module.exports = {
  activities,
  findByProject(projectId) {
    return activities
      .filter(activity => activity.project === projectId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  create(activity) {
    activities.push(activity);
    return activity;
  },
  clear() {
    activities.length = 0;
  }
};
