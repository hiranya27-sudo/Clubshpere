import { Router } from "express";
import MemberProfile from "../../models/MemberProfile.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get(
  "/",
  requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"),
  async (req, res, next) => {
    try {
<<<<<<< HEAD
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
      let profiles = await MemberProfile.find({ clubId: req.params.clubId })
        .populate("userId", "name email")
        .sort({ updatedAt: -1 });

      if (req.query.search) {
        const search = req.query.search.trim().toLowerCase();
        profiles = profiles.filter((profile) =>
          profile.userId?.name?.toLowerCase().includes(search) ||
          profile.userId?.email?.toLowerCase().includes(search) ||
          profile.position?.toLowerCase().includes(search)
        );
      }
      if (req.query.position) {
        const position = req.query.position.trim().toLowerCase();
        profiles = profiles.filter((profile) =>
          profile.position?.toLowerCase().includes(position)
        );
      }

      const total = profiles.length;
      const data = profiles.slice((page - 1) * limit, page * limit);
      res.json({
        data,
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
=======
      const profiles = await MemberProfile.find({ clubId: req.params.clubId })
        .populate("userId", "name email")
        .sort({ updatedAt: -1 });
      res.json({ data: profiles });
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/",
  requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"),
  async (req, res, next) => {
    try {
      const { phone = "", position = "", jerseyNumber, bio = "" } = req.body;
      const profile = await MemberProfile.findOneAndUpdate(
        { clubId: req.params.clubId, userId: req.user.id },
        {
          $set: {
            phone,
            position,
            ...(jerseyNumber !== undefined && jerseyNumber !== "" ? { jerseyNumber: Number(jerseyNumber) } : {}),
            bio,
          },
        },
        { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      res.status(201).json({ data: profile });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:profileId",
  requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"),
  async (req, res, next) => {
    try {
      const profile = await MemberProfile.findOne({
        _id: req.params.profileId,
        clubId: req.params.clubId,
      }).populate("userId", "name email");
      if (!profile) return res.status(404).json({ message: "Member profile not found" });
      res.json({ data: profile });
    } catch (error) {
      next(error);
    }
  }
);

router.patch("/:profileId", async (req, res, next) => {
  try {
    const profile = await MemberProfile.findOne({
      _id: req.params.profileId,
      clubId: req.params.clubId,
    });
    if (!profile) return res.status(404).json({ message: "Member profile not found" });

    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "active",
    });
    const canManage = membership?.role === "Club Admin";
    if (!canManage && profile.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: "Forbidden: profile access required" });
    }

    const allowed = ["phone", "position", "jerseyNumber", "bio"];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        update[field] = field === "jerseyNumber" ? Number(req.body[field]) : req.body[field];
      }
    }
    profile.set(update);
    await profile.save();
    res.json({ data: profile });
  } catch (error) {
    next(error);
  }
});

router.delete("/:profileId", async (req, res, next) => {
  try {
    const profile = await MemberProfile.findOne({
      _id: req.params.profileId,
      clubId: req.params.clubId,
    });
    if (!profile) return res.status(404).json({ message: "Member profile not found" });

    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "active",
    });
    const canManage = membership?.role === "Club Admin";
    if (!canManage && profile.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: "Forbidden: profile access required" });
    }

    await profile.deleteOne();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
