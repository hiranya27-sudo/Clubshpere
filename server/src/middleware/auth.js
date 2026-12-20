import jwt from "jsonwebtoken";

export const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const isMainAdmin = (user) =>
  user?.isMainAdmin === true ||
  (typeof user?.role === "string" &&
    ["admin", "main admin"].includes(user.role.toLowerCase()));

export const requireMainAdmin = (req, res, next) => {
  if (!isMainAdmin(req.user)) {
    return res.status(403).json({ message: "Main admin access required" });
  }

  return next();
};
