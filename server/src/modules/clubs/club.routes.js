import { Router } from "express";
import Club from "../../models/Club.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.post("/", async (req, res, next) => {
  try {
    const { name, sport, description } = req.body;
    if (!name || !sport) return res.status(400).json({ message: "Name and sport are required" });

    const club = await Club.create({ name, sport, description, ownerId: req.user.id });
    await ClubMembership.create({
      userId: req.user.id,
      clubId: club._id,
      role: "Club Admin",
      status: "active",
    });
    res.status(201).json({ data: club });
  } catch (error) {
    next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const memberships = await ClubMembership.find({
      userId: req.user.id,
      status: "active",
    }).populate("clubId");
    res.json({ data: memberships.map((membership) => membership.clubId).filter(Boolean) });
  } catch (error) {
    next(error);
  }
});

router.get("/:clubId", async (req, res, next) => {
  try {
    const membership = await ClubMembership.findOne({
      userId: req.user.id,
      clubId: req.params.clubId,
      status: "active",
    });
    if (!membership) return res.status(403).json({ message: "Forbidden: club access required" });

    const club = await Club.findById(req.params.clubId);
    if (!club) return res.status(404).json({ message: "Club not found" });
    res.json({ data: club });
  } catch (error) {
    next(error);
  }
});

router.get("/:clubId/context", async (req, res, next) => {
  try {
    const membership = await ClubMembership.findOne({
      userId: req.user.id,
      clubId: req.params.clubId,
      status: "active",
    });
    if (!membership) {
      return res.status(403).json({ message: "Forbidden: club access required" });
    }

    const club = await Club.findById(req.params.clubId);
    if (!club) return res.status(404).json({ message: "Club not found" });

    res.json({
      data: {
        club,
        membership: {
          role: membership.role,
          status: membership.status,
          joinedAt: membership.joinedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:clubId", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const club = await Club.findByIdAndUpdate(
      req.params.clubId,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!club) return res.status(404).json({ message: "Club not found" });
    res.json({ data: club });
  } catch (error) {
    next(error);
  }
});

router.delete("/:clubId", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const club = await Club.findByIdAndDelete(req.params.clubId);
    if (!club) return res.status(404).json({ message: "Club not found" });
    await ClubMembership.deleteMany({ clubId: req.params.clubId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
