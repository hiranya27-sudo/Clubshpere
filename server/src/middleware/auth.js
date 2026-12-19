import jwt from "jsonwebtoken";
import ClubMembership from "../models/ClubMembership.js";

export const requireAuth = (req, res, next) => {
<<<<<<< HEAD
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
=======
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
<<<<<<< HEAD
    next();
=======
    return next();
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

<<<<<<< HEAD
export const requireClubRole = (...allowedRoles) => async (req, res, next) => {
  const clubId = req.params.clubId || req.body.clubId;
  if (!clubId) {
    return res.status(400).json({ message: "clubId is required" });
  }

  try {
=======
export const requireActiveMembership = async (req, res, next) => {
  try {
    const clubId = req.params.clubId || req.body.clubId;
    if (!clubId) return res.status(400).json({ message: "clubId is required" });

>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
    const membership = await ClubMembership.findOne({
      userId: req.user.id,
      clubId,
      status: "active",
    });
<<<<<<< HEAD

    if (!membership || !allowedRoles.includes(membership.role)) {
      return res.status(403).json({ message: "Forbidden: insufficient club permissions" });
    }

    req.membership = membership;
    next();
  } catch (error) {
    next(error);
  }
};
=======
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
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
