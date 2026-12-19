<<<<<<< HEAD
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
=======
import express from "express";
import { requireAuth, requireClubRole, requireActiveMembership } from "../../middleware/auth.js";
import {
  addFixture,
  cancelRegistration,
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  listRegistrations,
  listResults,
  recordResult,
  registerForEvent,
  updateEvent,
  updateFixture,
} from "./event.controller.js";

const router = express.Router();

router.use(requireAuth);

router.get("/clubs/:clubId/events", requireActiveMembership, listEvents);
router.post(
  "/clubs/:clubId/events",
  requireClubRole("Club Admin", "Coach"),
  createEvent,
);
router.get("/clubs/:clubId/events/:eventId", requireActiveMembership, getEvent);
router.put(
  "/clubs/:clubId/events/:eventId",
  requireClubRole("Club Admin", "Coach"),
  updateEvent,
);
router.patch(
  "/clubs/:clubId/events/:eventId",
  requireClubRole("Club Admin", "Coach"),
  updateEvent,
);
router.delete(
  "/clubs/:clubId/events/:eventId",
  requireClubRole("Club Admin"),
  deleteEvent,
);

router.post(
  "/clubs/:clubId/events/:eventId/register",
  requireActiveMembership,
  registerForEvent,
);
router.delete(
  "/clubs/:clubId/events/:eventId/register",
  requireActiveMembership,
  cancelRegistration,
);
router.get(
  "/clubs/:clubId/events/:eventId/registrations",
  requireClubRole("Club Admin", "Coach"),
  listRegistrations,
);

router.post(
  "/clubs/:clubId/events/:eventId/fixtures",
  requireClubRole("Club Admin", "Coach"),
  addFixture,
);
router.patch(
  "/clubs/:clubId/events/:eventId/fixtures/:fixtureId",
  requireClubRole("Club Admin", "Coach"),
  updateFixture,
);

router.post(
  "/clubs/:clubId/events/:eventId/results",
  requireClubRole("Club Admin", "Coach"),
  recordResult,
);
router.get(
  "/clubs/:clubId/events/:eventId/results",
  requireActiveMembership,
  listResults,
);
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

export default router;
