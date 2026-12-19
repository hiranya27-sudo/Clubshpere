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

export default router;
