import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireMainAdmin } from "../../middleware/auth.js";
import ClubMembership from "../../models/ClubMembership.js";

const router = Router();
const mainAdminOnly = [requireAuth, requireMainAdmin];

const hasValidIds = (req, res, ...ids) => {
  if (ids.every((id) => mongoose.isValidObjectId(id))) {
    return true;
  }

  res.status(400).json({ message: "Invalid club or user ID" });
  return false;
};

router.get("/:clubId/admins", ...mainAdminOnly, async (req, res) => {
  if (!hasValidIds(req, res, req.params.clubId)) return;

  const admins = await ClubMembership.find(
    { clubId: req.params.clubId, role: "Club Admin", status: "active" },
    "userId role createdAt"
  );
  res.json({ admins });
});

router.post("/:clubId/admins", ...mainAdminOnly, async (req, res) => {
  const { clubId } = req.params;
  const userId = req.body?.userId;
  if (!hasValidIds(req, res, clubId, userId)) return;

  const membership = await ClubMembership.findOneAndUpdate(
    { clubId, userId, status: "active" },
    { $set: { role: "Club Admin" } },
    { new: true, runValidators: true, projection: "userId clubId role" }
  );

  if (!membership) {
    return res.status(404).json({ message: "Active club membership not found" });
  }

  return res.json({ membership });
});

router.delete("/:clubId/admins/:userId", ...mainAdminOnly, async (req, res) => {
  const { clubId, userId } = req.params;
  if (!hasValidIds(req, res, clubId, userId)) return;

  const membership = await ClubMembership.findOneAndUpdate(
    { clubId, userId, role: "Club Admin", status: "active" },
    { $set: { role: "Member" } },
    { new: true, runValidators: true, projection: "userId clubId role" }
  );

  if (!membership) {
    return res.status(404).json({ message: "Active club admin membership not found" });
  }

  return res.json({ membership });
});

export default router;
