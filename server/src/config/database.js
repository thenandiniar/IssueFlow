const mongoose = require("mongoose");
const dns = require("node:dns");
const User = require("../models/User");
const Project = require("../models/Project");

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  const dnsServers = process.env.MONGODB_DNS_SERVERS;

  if (dnsServers) {
    dns.setServers(
      dnsServers.split(",").map(server => server.trim()).filter(Boolean)
    );
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000
  });
  await Promise.all([User.init(), Project.init()]);

  console.log("MongoDB connected successfully");
}

module.exports = connectDatabase;
