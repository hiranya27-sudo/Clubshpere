import { Router } from "express";
import { requireAuth, requireActiveMembership, requireClubRole } from "../../middleware/auth.js";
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

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireActiveMembership, listEvents);
router.post("/", requireClubRole("Club Admin", "Coach"), createEvent);
router.get("/:eventId", requireActiveMembership, getEvent);
router.put("/:eventId", requireClubRole("Club Admin", "Coach"), updateEvent);
router.patch("/:eventId", requireClubRole("Club Admin", "Coach"), updateEvent);
router.delete("/:eventId", requireClubRole("Club Admin"), deleteEvent);

router.post("/:eventId/register", requireActiveMembership, registerForEvent);
router.delete("/:eventId/register", requireActiveMembership, cancelRegistration);
router.get("/:eventId/registrations", requireClubRole("Club Admin", "Coach"), listRegistrations);
router.post("/:eventId/fixtures", requireClubRole("Club Admin", "Coach"), addFixture);
router.patch("/:eventId/fixtures/:fixtureId", requireClubRole("Club Admin", "Coach"), updateFixture);
router.post("/:eventId/results", requireClubRole("Club Admin", "Coach"), recordResult);
router.get("/:eventId/results", requireActiveMembership, listResults);

export default router;
