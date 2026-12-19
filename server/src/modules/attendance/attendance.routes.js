import { Router } from "express";
<<<<<<< HEAD
import Attendance from "../../models/Attendance.js";
import Event from "../../models/Event.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";
=======
import mongoose from "mongoose";
import Attendance from "../../models/Attendance.js";
import TrainingAttendance from "../../models/TrainingAttendance.js";
import Event from "../../models/Event.js";
import TrainingSession from "../../models/TrainingSession.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";
import { emitClubEvent } from "../../sockets/index.js";
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

const router = Router({ mergeParams: true });

router.use(requireAuth);

<<<<<<< HEAD
router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.params.eventId) filter.eventId = req.params.eventId;
=======
router.get("/summary", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const sessions = await TrainingSession.find({ clubId: req.params.clubId })
      .select("title startAt endAt status coachId")
      .populate("coachId", "name email")
      .sort({ startAt: -1 });
    const attendance = await TrainingAttendance.aggregate([
      { $match: { clubId: new mongoose.Types.ObjectId(req.params.clubId) } },
      {
        $group: {
          _id: "$sessionId",
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $in: ["$attendanceStatus", ["present", "late"]] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ["$attendanceStatus", "absent"] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ["$attendanceStatus", "late"] }, 1, 0] } },
        },
      },
    ]);
    const bySession = new Map(attendance.map((row) => [row._id.toString(), row]));
    const data = sessions.map((session) => ({
      ...session.toObject(),
      attendance: bySession.get(session._id.toString()) || { total: 0, present: 0, absent: 0, late: 0 },
    }));
    res.json({
      data,
      totals: data.reduce(
        (totals, session) => ({
          sessions: totals.sessions + 1,
          attendees: totals.attendees + session.attendance.present,
          absent: totals.absent + session.attendance.absent,
        }),
        { sessions: 0, attendees: 0, absent: 0 }
      ),
    });
  } catch (error) {
    next(error);
  }
});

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
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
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
<<<<<<< HEAD
=======
    const io = req.app.get("io");
    if (io) emitClubEvent(io, req.params.clubId, "attendance:created", record);
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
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
    if (!membership) return res.status(403).json({ message: "Forbidden: club access required" });

    const record = await Attendance.findOneAndUpdate(
      { eventId, clubId: req.params.clubId, userId: req.user.id },
      { $set: { status: "present", recordedBy: req.user.id } },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
<<<<<<< HEAD
=======
    const io = req.app.get("io");
    if (io) emitClubEvent(io, req.params.clubId, "attendance:created", record);
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
    res.status(201).json({ data: record });
  } catch (error) {
    next(error);
  }
});

<<<<<<< HEAD
=======
router.post("/qr", async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ message: "sessionId is required" });
    const session = await TrainingSession.findOne({ _id: sessionId, clubId: req.params.clubId });
    if (!session) return res.status(404).json({ message: "Training session not found" });
    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "active",
    });
    if (!membership) return res.status(403).json({ message: "Forbidden: club access required" });

    let record;
    try {
      record = await TrainingAttendance.create({
        sessionId: session._id,
        clubId: req.params.clubId,
        memberId: req.user.id,
        attendanceStatus: "present",
        method: "QR",
        recordedBy: req.user.id,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: "Already checked in for this session" });
      }
      throw error;
    }

    const payload = await TrainingAttendance.findById(record._id).populate("memberId", "name email");
    const io = req.app.get("io");
    if (io) emitClubEvent(io, req.params.clubId, "attendance:created", payload);
    res.status(201).json({ data: payload });
  } catch (error) {
    next(error);
  }
});

>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
export default router;
