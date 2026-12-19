import { Router } from "express";
import Club from "../../models/Club.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";
<<<<<<< HEAD
=======
import MembershipApplication from "../../models/MembershipApplication.js";
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

const router = Router();

router.use(requireAuth);

<<<<<<< HEAD
=======
router.get("/:clubId/membership-stats", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const [memberships, applications] = await Promise.all([
      ClubMembership.find({ clubId: req.params.clubId }).select("status role"),
      MembershipApplication.find({ clubId: req.params.clubId }).select("status"),
    ]);
    const stats = {
      active: memberships.filter((membership) => membership.status === "active").length,
      suspended: memberships.filter((membership) => membership.status === "suspended").length,
      total: memberships.length,
      pendingApplications: applications.filter((application) => application.status === "pending").length,
      approvedApplications: applications.filter((application) => application.status === "approved").length,
      rejectedApplications: applications.filter((application) => application.status === "rejected").length,
      roles: {},
    };
    memberships.forEach((membership) => {
      stats.roles[membership.role] = (stats.roles[membership.role] || 0) + 1;
    });
    res.json({ data: stats });
  } catch (error) {
    next(error);
  }
});

>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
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
