import jwt from "jsonwebtoken";
import ClubMembership from "../models/ClubMembership.js";

export const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : null;
  if (!token) return res.status(401).json({ message: "Authentication required" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || "development-secret");
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const requireClubRole = (...allowedRoles) => async (req, res, next) => {
  const clubId = req.params.clubId || req.body?.clubId || req.query.clubId;
  if (!clubId) return res.status(400).json({ message: "clubId is required" });

  try {
    const membership = await ClubMembership.findOne({
      userId: req.user.id,
      clubId,
      status: "active",
    });
    if (!membership || !allowedRoles.includes(membership.role)) {
      return res.status(403).json({ message: "Forbidden: insufficient club permissions" });
    }
    req.membership = membership;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireActiveMembership = async (req, res, next) => {
  const clubId = req.params.clubId;
  const membership = await ClubMembership.findOne({
    userId: req.user.id,
    clubId,
    status: "active",
  });
  if (!membership) {
    return res.status(403).json({ message: "Active club membership required" });
  }
  req.membership = membership;
  next();
};
