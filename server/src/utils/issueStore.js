const issues = [];

module.exports = {
  issues,
  findById(id) {
    return issues.find(issue => issue.id === id);
  },
  findByProject(projectId) {
    return issues.filter(issue => issue.project === projectId);
  },
  create(issue) {
    issues.push(issue);
    return issue;
  },
  delete(id) {
    const index = issues.findIndex(issue => issue.id === id);
    if (index === -1) return false;
    issues.splice(index, 1);
    return true;
  },
  clear() {
    issues.length = 0;
  }
};
