const users = [];

module.exports = {
  users,
  findByEmail(email) {
    return users.find(user => user.email === email);
  },
  findById(id) {
    return users.find(user => user.id === id);
  },
  create(user) {
    users.push(user);
    return user;
  },
  clear() {
    users.length = 0;
  }
};
