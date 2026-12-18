import { Router } from "express";
import Event from "../../models/Event.js";
import Attendance from "../../models/Attendance.js";
import EventRegistration from "../../models/EventRegistration.js";
import CompetitionResult from "../../models/CompetitionResult.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    const events = await Event.find(filter)
      .populate("createdBy", "name email")
      .sort({ startAt: 1 });
    res.json({ data: events });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const {
      title,
      description = "",
      location = "",
      category = "General",
      maxParticipants,
      registrationDeadline,
      startAt,
      endAt,
      status,
    } = req.body;
    if (!title || !startAt || !endAt) {
      return res.status(400).json({ message: "Title, startAt and endAt are required" });
    }
    const event = await Event.create({
      clubId: req.params.clubId,
      title,
      description,
      location,
      category,
      maxParticipants,
      registrationDeadline,
      startAt,
      endAt,
      status,
      createdBy: req.user.id,
    });
    res.status(201).json({ data: event });
  } catch (error) {
    next(error);
  }
});

router.get("/:eventId", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    }).populate("createdBy", "name email");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ data: event });
  } catch (error) {
    next(error);
  }
});

router.patch("/:eventId", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const allowed = [
      "title",
      "description",
      "location",
      "category",
      "maxParticipants",
      "registrationDeadline",
      "startAt",
      "endAt",
      "status",
    ];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    }
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    event.set(update);
    await event.save();
    res.json({ data: event });
  } catch (error) {
    next(error);
  }
});

router.post("/:eventId/registrations", async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: req.user.id,
      status: "active",
    });
    if (!membership) return res.status(403).json({ message: "Forbidden: club access required" });

    if (event.registrationDeadline && new Date(event.registrationDeadline) < new Date()) {
      return res.status(400).json({ message: "Event registration deadline has passed" });
    }

    if (event.maxParticipants) {
      const count = await EventRegistration.countDocuments({
        eventId: event._id,
        clubId: req.params.clubId,
        status: "registered",
      });
      if (count >= event.maxParticipants) {
        return res.status(409).json({ message: "Event is full" });
      }
    }

    const existing = await EventRegistration.findOne({
      eventId: event._id,
      clubId: req.params.clubId,
      memberId: req.user.id,
    });
    if (existing) {
      return res.status(409).json({ message: "Already registered for this event" });
    }
    const registration = await EventRegistration.create({
      eventId: event._id,
      clubId: req.params.clubId,
      memberId: req.user.id,
      status: "registered",
    });
    res.status(201).json({ data: registration });
  } catch (error) {
    next(error);
  }
});

router.get("/:eventId/registrations", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    const registrations = await EventRegistration.find({
      eventId: event._id,
      clubId: req.params.clubId,
    })
      .populate("memberId", "name email")
      .sort({ createdAt: -1 });
    res.json({ data: registrations });
  } catch (error) {
    next(error);
  }
});

router.get("/:eventId/results", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    const results = await CompetitionResult.find({
      eventId: event._id,
      clubId: req.params.clubId,
    }).sort({ rank: 1 });
    res.json({ data: results });
  } catch (error) {
    next(error);
  }
});

router.post("/:eventId/results", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    const { participantName, rank, score = "", notes = "" } = req.body;
    if (!participantName || rank === undefined) {
      return res.status(400).json({ message: "participantName and rank are required" });
    }
    const result = await CompetitionResult.create({
      clubId: req.params.clubId,
      eventId: event._id,
      participantName,
      rank,
      score,
      notes,
    });
    res.status(201).json({ data: result });
  } catch (error) {
    next(error);
  }
});

router.delete("/:eventId", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    await Attendance.deleteMany({ eventId: event._id, clubId: req.params.clubId });
    await EventRegistration.deleteMany({ eventId: event._id, clubId: req.params.clubId });
    await CompetitionResult.deleteMany({ eventId: event._id, clubId: req.params.clubId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
