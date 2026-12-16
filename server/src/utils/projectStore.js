const Project = require("../models/Project");

const isTest = process.env.NODE_ENV === "test";
const projects = [];

function toProject(doc) {
  if (!doc) return null;
  const project = doc.toObject ? doc.toObject() : { ...doc };
  project.id = project._id || project.id;
  delete project._id;
  delete project.__v;
  return project;
}

module.exports = {
  projects,

  findById(id) {
    if (isTest) return projects.find(project => project.id === id);
    return Project.findById(id).then(toProject);
  },

  findByOwner(ownerId) {
    if (isTest) return projects.filter(project => project.owner === ownerId);
    return Project.find({ owner: ownerId }).then(docs => docs.map(toProject));
  },

  existsByKey(key) {
    if (isTest) return projects.some(project => project.key === key);
    return Project.exists({ key }).then(Boolean);
  },

  create(project) {
    if (isTest) {
      projects.push(project);
      return project;
    }

    return Project.create({
      _id: project.id,
      name: project.name,
      key: project.key,
      description: project.description,
      owner: project.owner,
      members: project.members
    }).then(toProject);
  },

  update(id, changes) {
    if (isTest) {
      const project = projects.find(item => item.id === id);
      if (!project) return null;
      Object.assign(project, changes);
      return project;
    }

    return Project.findByIdAndUpdate(
      id,
      { $set: changes },
      { returnDocument: "after", runValidators: true }
    ).then(toProject);
  },

  delete(id) {
    if (isTest) {
      const index = projects.findIndex(project => project.id === id);
      if (index === -1) return false;
      projects.splice(index, 1);
      return true;
    }

    return Project.findByIdAndDelete(id).then(Boolean);
  },

  clear() {
    if (isTest) projects.length = 0;
  }
};
