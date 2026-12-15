import { Router } from "express";
import Notification from "../../models/Notification.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);
router.use(requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"));

router.get("/", async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId, userId: req.user.id };
    if (req.query.isRead !== undefined) filter.isRead = req.query.isRead === "true";
    const notifications = await Notification.find(filter).sort({ createdAt: -1 });
    res.json({ data: notifications });
  } catch (error) {
    next(error);
  }
});

router.patch("/:notificationId/read", async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.notificationId,
        clubId: req.params.clubId,
        userId: req.user.id,
      },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    res.json({ data: notification });
  } catch (error) {
    next(error);
  }
});

export default router;
