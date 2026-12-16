const Comment = require("../models/Comment");

const isTest = process.env.NODE_ENV === "test";
const comments = [];

function toComment(doc) {
  if (!doc) return null;
  const comment = doc.toObject ? doc.toObject() : { ...doc };
  comment.id = comment._id || comment.id;
  delete comment._id;
  delete comment.__v;
  return comment;
}

module.exports = {
  comments,

  findByIssue(issueId) {
    if (isTest) return comments.filter(comment => comment.issue === issueId);
    return Comment.find({ issue: issueId })
      .sort({ createdAt: 1 })
      .then(docs => docs.map(toComment));
  },

  create(comment) {
    if (isTest) {
      comments.push(comment);
      return comment;
    }

    return Comment.create({
      _id: comment.id,
      issue: comment.issue,
      author: comment.author,
      content: comment.content
    }).then(toComment);
  },

  clear() {
    if (isTest) comments.length = 0;
  }
};
