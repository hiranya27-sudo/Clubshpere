import { Router } from "express";
import ClubMembership from "../../models/ClubMembership.js";
import TrainingSession from "../../models/TrainingSession.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";
import { emitClubEvent } from "../../sockets/index.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const sessions = await TrainingSession.find({ clubId: req.params.clubId })
      .populate("coachId", "name email")
      .sort({ startAt: 1 });
    res.json({ data: sessions });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const { title, location = "", startAt, endAt, coachId = req.user.id } = req.body;
    if (!title || !startAt || !endAt) {
      return res.status(400).json({ message: "Title, startAt and endAt are required" });
    }
    const coachMembership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: coachId,
      status: "active",
      role: { $in: ["Club Admin", "Coach"] },
    });
    if (!coachMembership) {
      return res.status(400).json({ message: "Assigned coach must be an active club coach" });
    }
    const session = await TrainingSession.create({
      clubId: req.params.clubId,
      title,
      location,
      startAt,
      endAt,
      coachId,
      createdBy: req.user.id,
    });
    const io = req.app.get("io");
    if (io) emitClubEvent(io, req.params.clubId, "training:updated", session);
    res.status(201).json({ data: session });
  } catch (error) {
    next(error);
  }
});

router.patch("/:sessionId", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const allowed = ["title", "location", "startAt", "endAt", "coachId", "status"];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    }
    if (update.coachId) {
      const membership = await ClubMembership.findOne({
        clubId: req.params.clubId,
        userId: update.coachId,
        status: "active",
        role: { $in: ["Club Admin", "Coach"] },
      });
      if (!membership) {
        return res.status(400).json({ message: "Assigned coach must be an active club coach" });
      }
    }
    const session = await TrainingSession.findOne({
      _id: req.params.sessionId,
      clubId: req.params.clubId,
    });
    if (!session) return res.status(404).json({ message: "Training session not found" });
    session.set(update);
    await session.save();
    const io = req.app.get("io");
    if (io) emitClubEvent(io, req.params.clubId, "training:updated", session);
    res.json({ data: session });
  } catch (error) {
    next(error);
  }
});

export default router;
