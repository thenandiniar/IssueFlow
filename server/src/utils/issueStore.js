const Issue = require("../models/Issue");

const isTest = process.env.NODE_ENV === "test";
const issues = [];

function toIssue(doc) {
  if (!doc) return null;

  const issue = doc.toObject ? doc.toObject() : { ...doc };
  issue.id = issue._id || issue.id;
  delete issue._id;
  delete issue.__v;
  return issue;
}

module.exports = {
  issues,

  findById(id) {
    if (isTest) return issues.find(issue => issue.id === id);
    return Issue.findById(id).then(toIssue);
  },

  findByProject(projectId) {
    if (isTest) return issues.filter(issue => issue.project === projectId);
    return Issue.find({ project: projectId }).then(docs => docs.map(toIssue));
  },

  create(issue) {
    if (isTest) {
      issues.push(issue);
      return issue;
    }

    return Issue.create({
      _id: issue.id,
      title: issue.title,
      description: issue.description,
      project: issue.project,
      reporter: issue.reporter,
      assignee: issue.assignee,
      status: issue.status,
      priority: issue.priority,
      dueDate: issue.dueDate
    }).then(toIssue);
  },

  update(id, changes) {
    if (isTest) {
      const issue = issues.find(item => item.id === id);
      if (!issue) return null;
      Object.assign(issue, changes);
      return issue;
    }

    return Issue.findByIdAndUpdate(
      id,
      { $set: changes },
      { returnDocument: "after", runValidators: true }
    ).then(toIssue);
  },

  delete(id) {
    if (isTest) {
      const index = issues.findIndex(issue => issue.id === id);
      if (index === -1) return false;
      issues.splice(index, 1);
      return true;
    }

    return Issue.findByIdAndDelete(id).then(Boolean);
  },

  clear() {
    if (isTest) issues.length = 0;
  }
};
