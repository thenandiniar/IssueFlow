const jwt = require("jsonwebtoken");
const userStore = require("../utils/userStore");

async function authenticate(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  try {
    const token = authorization.slice(7);
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "local-development-secret"
    );

    const user = await userStore.findById(decoded.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists"
      });
    }

    req.user = { id: user.id, name: user.name, email: user.email };
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    return next(error);
  }
}

module.exports = authenticate;
