import { Router } from "express";
import Announcement from "../../models/Announcement.js";
import Notification from "../../models/Notification.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";
import { emitClubEvent } from "../../sockets/index.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const announcements = await Announcement.find({ clubId: req.params.clubId })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
    res.json({ data: announcements });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Coach"), async (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }

    const announcement = await Announcement.create({
      clubId: req.params.clubId,
      title,
      content,
      createdBy: req.user.id,
    });

    const memberships = await ClubMembership.find({
      clubId: req.params.clubId,
      status: "active",
    }).select("userId");
    const notifications = await Notification.insertMany(
      memberships
        .filter((membership) => membership.userId.toString() !== req.user.id)
        .map((membership) => ({
          clubId: req.params.clubId,
          userId: membership.userId,
          title: `New announcement: ${title}`,
          message: content.slice(0, 1000),
          type: "announcement",
        }))
    );

    const io = req.app.get("io");
    if (io) {
      emitClubEvent(io, req.params.clubId, "announcement:new", { announcement });
      notifications.forEach((notification) => {
        emitClubEvent(io, req.params.clubId, "notification:new", {
          notification,
          userId: notification.userId,
        });
      });
    }

    res.status(201).json({ data: announcement });
  } catch (error) {
    next(error);
  }
});

export default router;
