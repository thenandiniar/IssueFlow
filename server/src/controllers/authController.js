const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const userStore = require("../utils/userStore");

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().transform(value => value.toLowerCase()),
  password: z.string().min(8).max(72)
});

const loginSchema = z.object({
  email: z.string().trim().email().transform(value => value.toLowerCase()),
  password: z.string().min(1).max(72)
});

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET || "local-development-secret",
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}

async function register(req, res) {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid registration details",
      errors: parsed.error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
  }

  const { name, email, password } = parsed.data;

  if (userStore.findByEmail(email)) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists"
    });
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = userStore.create({
    id: require("crypto").randomUUID(),
    name,
    email,
    password: hashedPassword,
    createdAt: new Date()
  });

  return res.status(201).json({
    success: true,
    message: "Account created successfully",
    token: createToken(user),
    user: { id: user.id, name: user.name, email: user.email }
  });
}

async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid login details"
    });
  }

  const { email, password } = parsed.data;
  const user = userStore.findByEmail(email);

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password"
    });
  }

  return res.status(200).json({
    success: true,
    message: "Login successful",
    token: createToken(user),
    user: { id: user.id, name: user.name, email: user.email }
  });
}

module.exports = { register, login };
