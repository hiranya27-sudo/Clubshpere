import { Router } from "express";
import MembershipApplication from "../../models/MembershipApplication.js";
import ClubMembership from "../../models/ClubMembership.js";
import Notification from "../../models/Notification.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.post("/", async (req, res, next) => {
  try {
    const application = await MembershipApplication.findOneAndUpdate(
      { clubId: req.params.clubId, userId: req.user.id },
      { $set: { message: req.body.message || "", status: "pending" } },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ data: application });
  } catch (error) {
    next(error);
  }
});

router.get("/", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const filter = { clubId: req.params.clubId };
    if (["pending", "approved", "rejected"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    let applications = await MembershipApplication.find(filter)
      .populate("userId", "name email")
      .sort({ createdAt: -1 });
    if (req.query.search) {
      const search = req.query.search.trim().toLowerCase();
      applications = applications.filter((application) =>
        application.userId?.name?.toLowerCase().includes(search) ||
        application.userId?.email?.toLowerCase().includes(search)
      );
    }

    const total = applications.length;
    const data = applications.slice((page - 1) * limit, page * limit);
    res.json({
      data,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/members",
  requireClubRole("Club Admin"),
  async (req, res, next) => {
    try {
      const page = Math.max(Number(req.query.page) || 1, 1);
      const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
      const filter = { clubId: req.params.clubId };
      if (["active", "suspended"].includes(req.query.status)) {
        filter.status = req.query.status;
      }
      if (["Club Admin", "Coach", "Equipment Manager", "Member"].includes(req.query.role)) {
        filter.role = req.query.role;
      }

      let memberships = await ClubMembership.find(filter)
        .populate("userId", "name email")
        .sort({ joinedAt: -1 });
      if (req.query.search) {
        const search = req.query.search.trim().toLowerCase();
        memberships = memberships.filter((membership) =>
          membership.userId?.name?.toLowerCase().includes(search) ||
          membership.userId?.email?.toLowerCase().includes(search)
        );
      }

      const total = memberships.length;
      const data = memberships.slice((page - 1) * limit, page * limit);
      res.json({
        data,
        meta: { page, limit, total, pages: Math.ceil(total / limit) },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/members/:membershipId",
  requireClubRole("Club Admin"),
  async (req, res, next) => {
    try {
      const allowedRoles = ["Club Admin", "Coach", "Equipment Manager", "Member"];
      const allowedStatuses = ["active", "suspended"];
      const update = {};
      if (req.body.role !== undefined) {
        if (!allowedRoles.includes(req.body.role)) {
          return res.status(400).json({ message: "Invalid club role" });
        }
        update.role = req.body.role;
      }
      if (req.body.status !== undefined) {
        if (!allowedStatuses.includes(req.body.status)) {
          return res.status(400).json({ message: "Invalid membership status" });
        }
        update.status = req.body.status;
      }
      if (Object.keys(update).length === 0) {
        return res.status(400).json({ message: "Role or status is required" });
      }

      const membership = await ClubMembership.findOneAndUpdate(
        { _id: req.params.membershipId, clubId: req.params.clubId },
        { $set: update },
        { returnDocument: "after", runValidators: true }
      ).populate("userId", "name email");
      if (!membership) return res.status(404).json({ message: "Club membership not found" });
      res.json({ data: membership });
    } catch (error) {
      next(error);
    }
  }
);

router.patch("/:applicationId", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected" });
    }

    const application = await MembershipApplication.findOne({
      _id: req.params.applicationId,
      clubId: req.params.clubId,
    });
    if (!application) return res.status(404).json({ message: "Membership application not found" });

    application.status = status;
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    await application.save();

    if (status === "approved") {
      await ClubMembership.findOneAndUpdate(
        { clubId: req.params.clubId, userId: application.userId },
        { $set: { role: "Member", status: "active" } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );
    }

    await Notification.create({
      clubId: req.params.clubId,
      userId: application.userId,
      title: `Membership application ${status}`,
      message: `Your membership application was ${status}.`,
      type: "membership",
    });

    res.json({ data: application });
  } catch (error) {
    next(error);
  }
});

export default router;
