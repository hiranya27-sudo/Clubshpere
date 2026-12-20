import jwt from "jsonwebtoken";
import ClubMembership from "../models/ClubMembership.js";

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
  (process.env.MAIN_ADMIN_USER_ID &&
    String(user?.id) === process.env.MAIN_ADMIN_USER_ID) ||
  user?.isMainAdmin === true ||
  (typeof user?.role === "string" &&
    ["admin", "main admin"].includes(user.role.toLowerCase()));

export const requireMainAdmin = (req, res, next) => {
  if (!isMainAdmin(req.user)) {
    return res.status(403).json({ message: "Main admin access required" });
  }

  return next();
};

export const requireMainAdminOrClubRole = (...allowedRoles) => {
  const requireClubRoleForRoute = requireClubRole(...allowedRoles);

  return (req, res, next) => {
    if (isMainAdmin(req.user)) {
      return next();
    }

    return requireClubRoleForRoute(req, res, next);
  };
};

export const requireActiveMembership = async (req, res, next) => {
  try {
    const clubId = req.params.clubId || req.body.clubId;
    if (!clubId) return res.status(400).json({ message: "clubId is required" });

    const membership = await ClubMembership.findOne({
      userId: req.user.id,
      clubId,
      status: "active",
    });
    if (!membership) {
      return res.status(403).json({ message: "Forbidden: club access required" });
    }
    req.membership = membership;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireClubRole = (...allowedRoles) =>
  async (req, res, next) => {
    try {
      const clubId = req.params.clubId || req.body.clubId;
      if (!clubId) return res.status(400).json({ message: "clubId is required" });

      const membership = await ClubMembership.findOne({
        userId: req.user.id,
        clubId,
        status: "active",
      });
      if (!membership || !allowedRoles.includes(membership.role)) {
        return res.status(403).json({ message: "Forbidden: insufficient club permissions" });
      }
      req.membership = membership;
      return next();
    } catch (error) {
      return next(error);
    }
  };
