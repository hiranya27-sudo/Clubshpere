import jwt from "jsonwebtoken";
import ClubMembership from "../models/ClubMembership.js";

export const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const requireClubRole = (...allowedRoles) => async (req, res, next) => {
  const clubId = req.params.clubId || req.body.clubId;
  if (!clubId) {
    return res.status(400).json({ message: "clubId is required" });
  }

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

export const requireActiveClubMembership = async (req, res, next) => {
  const clubId = req.params.clubId || req.body.clubId;
  if (!clubId) {
    return res.status(400).json({ message: "clubId is required" });
  }

  try {
    const membership = await ClubMembership.findOne({
      userId: req.user.id,
      clubId,
      status: "active",
    });
    if (!membership) {
      return res.status(403).json({ message: "Forbidden: club access required" });
    }
    req.membership = membership;
    next();
  } catch (error) {
    next(error);
  }
};
