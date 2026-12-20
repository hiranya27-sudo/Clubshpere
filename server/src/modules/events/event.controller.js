import mongoose from "mongoose";
import Event from "../../models/Event.js";
import Attendance from "../../models/Attendance.js";
import EventRegistration from "../../models/EventRegistration.js";
import CompetitionResult from "../../models/CompetitionResult.js";

const isValidObjectId = (value) => mongoose.isValidObjectId(value);

export const listEvents = async (req, res, next) => {
  try {
    const { category, status, search, page = 1, limit = 20 } = req.query;
    const filter = { clubId: req.params.clubId };
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search) filter.title = { $regex: search, $options: "i" };

    const numericPage = Math.max(Number(page) || 1, 1);
    const numericLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ startDate: 1 })
        .skip((numericPage - 1) * numericLimit)
        .limit(numericLimit),
      Event.countDocuments(filter),
    ]);
    res.json({
      data: events,
      pagination: {
        page: numericPage,
        limit: numericLimit,
        total,
        pages: Math.ceil(total / numericLimit),
      },
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.message?.includes("End date")) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const startDate = req.body.startDate || req.body.startAt;
    const endDate = req.body.endDate || req.body.endAt;
    const venue = req.body.venue || req.body.location;
    const event = await Event.create({
      ...req.body,
      ...(startDate ? { startDate } : {}),
      ...(startDate ? { startAt: startDate } : {}),
      ...(endDate ? { endDate } : {}),
      ...(endDate ? { endAt: endDate } : {}),
      ...(venue !== undefined ? { venue, location: venue } : {}),
      clubId: req.params.clubId,
      createdBy: req.user.id,
    });
    res.status(201).json({ data: event });
  } catch (error) {
    if (error.name === "ValidationError" || error.message?.includes("End date")) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

export const getEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ data: event });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const update = { ...req.body };
    if (update.startAt) update.startDate = update.startAt;
    if (update.startDate) update.startAt = update.startDate;
    if (update.endAt) update.endDate = update.endAt;
    if (update.endDate) update.endAt = update.endDate;
    if (update.location !== undefined) update.venue = update.location;
    if (update.venue !== undefined) update.location = update.venue;
    const event = await Event.findOneAndUpdate(
      { _id: req.params.eventId, clubId: req.params.clubId },
      update,
      { new: true, runValidators: true },
    );
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json({ data: event });
  } catch (error) {
    if (error.name === "ValidationError" || error.message?.includes("End date")) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    await Promise.all([
      Attendance.deleteMany({ eventId: event._id, clubId: req.params.clubId }),
      EventRegistration.deleteMany({ eventId: event._id }),
      CompetitionResult.deleteMany({ eventId: event._id }),
    ]);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.status === "cancelled" || event.status === "completed") {
      return res.status(400).json({ message: "Event is not open for registration" });
    }

    if (event.capacity) {
      const activeCount = await EventRegistration.countDocuments({
        eventId: event._id,
        status: "registered",
      });
      if (activeCount >= event.capacity) {
        return res.status(409).json({ message: "Event is at capacity" });
      }
    }

    const registration = await EventRegistration.create({
      clubId: req.params.clubId,
      eventId: event._id,
      memberId: req.user.id,
      status: "registered",
    });
    res.status(201).json(registration);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Already registered for this event" });
    }
    next(error);
  }
};

export const cancelRegistration = async (req, res, next) => {
  try {
    const registration = await EventRegistration.findOneAndUpdate(
      {
        eventId: req.params.eventId,
        memberId: req.user.id,
        clubId: req.params.clubId,
      },
      { status: "cancelled" },
      { new: true },
    );
    if (!registration) return res.status(404).json({ message: "Registration not found" });
    res.json(registration);
  } catch (error) {
    next(error);
  }
};

export const listRegistrations = async (req, res, next) => {
  try {
    const registrations = await EventRegistration.find({
      eventId: req.params.eventId,
      clubId: req.params.clubId,
      status: { $ne: "cancelled" },
    }).populate("memberId", "name email");
    res.json(registrations);
  } catch (error) {
    next(error);
  }
};

export const addFixture = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });

    event.fixtures.push(req.body);
    await event.save();
    res.status(201).json(event.fixtures[event.fixtures.length - 1]);
  } catch (error) {
    next(error);
  }
};

export const updateFixture = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.fixtureId)) {
      return res.status(400).json({ message: "Invalid fixtureId" });
    }
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const fixture = event.fixtures.id(req.params.fixtureId);
    if (!fixture) return res.status(404).json({ message: "Fixture not found" });
    Object.assign(fixture, req.body);
    await event.save();
    res.json(fixture);
  } catch (error) {
    next(error);
  }
};

export const recordResult = async (req, res, next) => {
  try {
    const event = await Event.findOne({
      _id: req.params.eventId,
      clubId: req.params.clubId,
    });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const result = await CompetitionResult.create({
      ...req.body,
      clubId: req.params.clubId,
      eventId: event._id,
      recordedBy: req.user.id,
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

export const listResults = async (req, res, next) => {
  try {
    const results = await CompetitionResult.find({
      eventId: req.params.eventId,
      clubId: req.params.clubId,
    }).sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    next(error);
  }
};
