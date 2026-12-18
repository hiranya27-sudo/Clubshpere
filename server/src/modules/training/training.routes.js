import { Router } from "express";
import TrainingSession from "../../models/TrainingSession.js";
import Attendance from "../../models/Attendance.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.query.status) filter.status = req.query.status;
    const sessions = await TrainingSession.find(filter)
      .populate("coachId", "name email")
      .populate("createdBy", "name email")
      .sort({ startAt: 1 });
    res.json({ data: sessions });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const { title, description = "", location = "", coachId = null, startAt, endAt, status } = req.body;
    if (!title || !startAt || !endAt) {
      return res.status(400).json({ message: "Title, startAt and endAt are required" });
    }
    if (coachId) {
      const coachMembership = await ClubMembership.findOne({
        clubId: req.params.clubId,
        userId: coachId,
        status: "active",
        role: { $in: ["Club Admin", "Coach"] },
      });
      if (!coachMembership) {
        return res.status(400).json({ message: "Assigned coach must be an active club coach" });
      }
    }
    const session = await TrainingSession.create({
      clubId: req.params.clubId,
      title,
      description,
      location,
      coachId,
      startAt,
      endAt,
      status,
      qrCode: req.body.qrCode || null,
      createdBy: req.user.id,
    });
    res.status(201).json({ data: session });
  } catch (error) {
    next(error);
  }
});

router.get("/:sessionId", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const session = await TrainingSession.findOne({
      _id: req.params.sessionId,
      clubId: req.params.clubId,
    }).populate("coachId", "name email");
    if (!session) return res.status(404).json({ message: "Training session not found" });
    res.json({ data: session });
  } catch (error) {
    next(error);
  }
});

router.patch("/:sessionId", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const allowed = ["title", "description", "location", "coachId", "startAt", "endAt", "status", "qrCode"];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    }
    if (update.coachId) {
      const coachMembership = await ClubMembership.findOne({
        clubId: req.params.clubId,
        userId: update.coachId,
        status: "active",
        role: { $in: ["Club Admin", "Coach"] },
      });
      if (!coachMembership) {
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
    res.json({ data: session });
  } catch (error) {
    next(error);
  }
});

router.delete("/:sessionId", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const session = await TrainingSession.findOneAndDelete({
      _id: req.params.sessionId,
      clubId: req.params.clubId,
    });
    if (!session) return res.status(404).json({ message: "Training session not found" });
    await Attendance.deleteMany({ sessionId: session._id, clubId: req.params.clubId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

router.post("/:sessionId/check-in", async (req, res, next) => {
  try {
    const session = await TrainingSession.findOne({
      _id: req.params.sessionId,
      clubId: req.params.clubId,
    });
    if (!session) return res.status(404).json({ message: "Training session not found" });
    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "active",
    });
    if (!membership) return res.status(403).json({ message: "Forbidden: club access required" });

    try {
      const record = await Attendance.create({
        clubId: req.params.clubId,
        sessionId: session._id,
        memberId: req.user.id,
        attendanceStatus: "present",
        status: "present",
        checkInTime: new Date(),
        method: "QR",
        recordedBy: req.user.id,
      });
      res.status(201).json({ data: record });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: "Already checked in for this session" });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

export default router;
