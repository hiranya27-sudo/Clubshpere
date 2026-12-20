import { Router } from "express";
import Notification from "../../models/Notification.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/unread-count", async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      clubId: req.params.clubId,
      userId: req.user.id,
      isRead: false,
    });
    res.json({ data: { unreadCount: count } });
  } catch (error) {
    next(error);
  }
});

router.patch("/read-all", async (req, res, next) => {
  try {
    await Notification.updateMany(
      { clubId: req.params.clubId, userId: req.user.id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ data: { unreadCount: 0 } });
  } catch (error) {
    next(error);
  }
});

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
