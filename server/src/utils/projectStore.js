const projects = [];

module.exports = {
  projects,
  findById(id) {
    return projects.find(project => project.id === id);
  },
  findByOwner(ownerId) {
    return projects.filter(project => project.owner === ownerId);
  },
  create(project) {
    projects.push(project);
    return project;
  },
  delete(id) {
    const index = projects.findIndex(project => project.id === id);
    if (index === -1) return false;
    projects.splice(index, 1);
    return true;
  },
  clear() {
    projects.length = 0;
  }
};
