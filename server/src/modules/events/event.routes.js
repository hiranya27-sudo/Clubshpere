import { Router } from "express";
import Event from "../../models/Event.js";
import Attendance from "../../models/Attendance.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const events = await Event.find({ clubId: req.params.clubId })
      .populate("createdBy", "name email")
      .sort({ startAt: 1 });
    res.json({ data: events });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const { title, description = "", location = "", startAt, endAt, status } = req.body;
    if (!title || !startAt || !endAt) {
      return res.status(400).json({ message: "Title, startAt and endAt are required" });
    }
    const event = await Event.create({
      clubId: req.params.clubId,
      title,
      description,
      location,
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
    const allowed = ["title", "description", "location", "startAt", "endAt", "status"];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    }
    const event = await Event.findOneAndUpdate(
      { _id: req.params.eventId, clubId: req.params.clubId },
      { $set: update },
      { returnDocument: "after", runValidators: true }
    );
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ data: event });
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
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
