const User = require("../models/User");

const isTest = process.env.NODE_ENV === "test";
const users = [];

function toUser(doc) {
  if (!doc) return null;

  const user = doc.toObject ? doc.toObject() : { ...doc };
  user.id = user._id || user.id;
  delete user._id;
  delete user.__v;
  return user;
}

module.exports = {
  users,

  findByEmail(email) {
    if (isTest) return users.find(user => user.email === email);
    return User.findOne({ email }).select("+passwordHash").then(toUser);
  },

  findById(id) {
    if (isTest) return users.find(user => user.id === id);
    return User.findById(id).then(toUser);
  },

  create(user) {
    if (isTest) {
      users.push(user);
      return user;
    }

    return User.create({
      _id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash || user.password,
      avatar: user.avatar || ""
    }).then(toUser);
  },

  clear() {
    if (isTest) users.length = 0;
  }
};
