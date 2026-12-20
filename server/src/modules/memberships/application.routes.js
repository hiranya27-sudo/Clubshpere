import { Router } from "express";
import MembershipApplication from "../../models/MembershipApplication.js";
import ClubMembership from "../../models/ClubMembership.js";
import MemberProfile from "../../models/MemberProfile.js";
import Notification from "../../models/Notification.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";
import { emitClubEvent } from "../../sockets/index.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/stats", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const [memberships, applications] = await Promise.all([
      ClubMembership.find({ clubId: req.params.clubId }).select("status role"),
      MembershipApplication.find({ clubId: req.params.clubId }).select("status"),
    ]);

    const membershipCounts = { active: 0, suspended: 0 };
    const roleCounts = { "Club Admin": 0, Coach: 0, "Equipment Manager": 0, Member: 0 };
    memberships.forEach((membership) => {
      membershipCounts[membership.status] = (membershipCounts[membership.status] || 0) + 1;
      roleCounts[membership.role] = (roleCounts[membership.role] || 0) + 1;
    });

    const applicationCounts = { pending: 0, approved: 0, rejected: 0 };
    applications.forEach((application) => {
      applicationCounts[application.status] = (applicationCounts[application.status] || 0) + 1;
    });

    res.json({
      data: {
        totals: { memberships: memberships.length, applications: applications.length },
        memberships: membershipCounts,
        roles: roleCounts,
        applications: applicationCounts,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/members", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.role) filter.role = req.query.role;
    let members = await ClubMembership.find(filter)
      .populate("userId", "name email")
      .sort({ joinedAt: -1 });
    if (req.query.search) {
      const search = req.query.search.trim().toLowerCase();
      members = members.filter(({ userId }) =>
        userId?.name?.toLowerCase().includes(search) ||
        userId?.email?.toLowerCase().includes(search)
      );
    }
    res.json({ data: members });
  } catch (error) {
    next(error);
  }
});

router.get("/coaches", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const coaches = await ClubMembership.find({
      clubId: req.params.clubId,
      role: "Coach",
      status: "active",
    })
      .populate("userId", "name email")
      .sort({ joinedAt: 1 });
    const profiles = await MemberProfile.find({
      clubId: req.params.clubId,
      userId: { $in: coaches.map((coach) => coach.userId?._id).filter(Boolean) },
    }).select("userId position jerseyNumber bio phone");
    const profileByUserId = new Map(
      profiles.map((profile) => [profile.userId.toString(), profile])
    );
    res.json({
      data: coaches.map((coach) => ({
        ...coach.toObject(),
        profile: profileByUserId.get(coach.userId?._id?.toString()) || null,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/members/:memberId", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const allowedRoles = ["Club Admin", "Coach", "Equipment Manager", "Member"];
    const update = {};
    if (req.body.status !== undefined) {
      if (!["active", "suspended"].includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid membership status" });
      }
      update.status = req.body.status;
    }
    if (req.body.role !== undefined) {
      if (!allowedRoles.includes(req.body.role)) {
        return res.status(400).json({ message: "Invalid membership role" });
      }
      update.role = req.body.role;
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: "Status or role is required" });
    }

    const membership = await ClubMembership.findOneAndUpdate(
      { _id: req.params.memberId, clubId: req.params.clubId },
      { $set: update },
      { returnDocument: "after", runValidators: true }
    ).populate("userId", "name email");
    if (!membership) return res.status(404).json({ message: "Club member not found" });
    res.json({ data: membership });
  } catch (error) {
    next(error);
  }
});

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
    const applications = await MembershipApplication.find({ clubId: req.params.clubId })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });
    res.json({ data: applications });
  } catch (error) {
    next(error);
  }
});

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

    const notification = await Notification.create({
      clubId: req.params.clubId,
      userId: application.userId,
      title: `Membership application ${status}`,
      message: `Your membership application was ${status}.`,
      type: "membership",
    });

    const io = req.app.get("io");
    if (io) {
      emitClubEvent(io, req.params.clubId, "notification:new", {
        notification,
        userId: notification.userId,
      });
    }

    res.json({ data: application });
  } catch (error) {
    next(error);
  }
});

export default router;
