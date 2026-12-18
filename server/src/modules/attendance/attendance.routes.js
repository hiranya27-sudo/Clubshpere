import { Router } from "express";
import Attendance from "../../models/Attendance.js";
import Event from "../../models/Event.js";
import TrainingSession from "../../models/TrainingSession.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.params.eventId) {
      const event = await Event.findOne({
        _id: req.params.eventId,
        clubId: req.params.clubId,
      });
      if (!event) return res.status(404).json({ message: "Event not found" });
      filter.eventId = req.params.eventId;
    }
    const records = await Attendance.find(filter)
      .populate("userId", "name email")
      .populate("recordedBy", "name email")
      .sort({ createdAt: -1 });
    res.json({ data: records });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.body.eventId;
    const { userId, status = "present" } = req.body;
    if (!eventId || !userId) {
      return res.status(400).json({ message: "eventId and userId are required" });
    }
    const event = await Event.findOne({ _id: eventId, clubId: req.params.clubId });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId,
      status: "active",
    });
    if (!membership) return res.status(404).json({ message: "Club member not found" });

    const record = await Attendance.findOneAndUpdate(
      { eventId, clubId: req.params.clubId, userId },
      {
        $set: {
          status,
          recordedBy: req.user.id,
        },
      },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ data: record });
  } catch (error) {
    next(error);
  }
});

router.post("/check-in", async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    if (!eventId) return res.status(400).json({ message: "eventId is required" });
    const event = await Event.findOne({ _id: eventId, clubId: req.params.clubId });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "active",
    });

    router.post("/qr", async (req, res, next) => {
      try {
        const { sessionId } = req.body;
        if (!sessionId) return res.status(400).json({ message: "sessionId is required" });
        const session = await TrainingSession.findOne({
          _id: sessionId,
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
    if (!membership) return res.status(403).json({ message: "Forbidden: club access required" });

    const existing = await Attendance.findOne({
      eventId,
      clubId: req.params.clubId,
      userId: req.user.id,
    });
    if (existing) {
      return res.status(409).json({ message: "Already checked in for this event" });
    }
    const record = await Attendance.create({
      eventId,
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "present",
      recordedBy: req.user.id,
    });
    res.status(201).json({ data: record });
  } catch (error) {
    next(error);
  }
});

export default router;
