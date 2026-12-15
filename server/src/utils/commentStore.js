const comments = [];

module.exports = {
  comments,
  findByIssue(issueId) {
    return comments.filter(comment => comment.issue === issueId);
  },
  create(comment) {
    comments.push(comment);
    return comment;
  },
  clear() {
    comments.length = 0;
  }
};
