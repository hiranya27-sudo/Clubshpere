import { Router } from "express";
import MembershipApplication from "../../models/MembershipApplication.js";
import ClubMembership from "../../models/ClubMembership.js";
import MemberProfile from "../../models/MemberProfile.js";
import User from "../../models/User.js";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { requireAuth, requireClubRole, requireMainAdminOrClubRole } from "../../middleware/auth.js";
import { reviewMembershipApplication } from "./application-review.js";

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

router.post("/coaches", requireClubRole("Club Admin"), async (req, res, next) => {
  try {
    const { name, email, phone = "", position = "", bio = "" } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!name || !normalizedEmail) {
      return res.status(400).json({ message: "Coach name and email are required" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Enter a valid coach email" });
    }

    let user = await User.findOne({ email: normalizedEmail });
    let temporaryPassword = "";
    if (!user) {
      temporaryPassword = randomBytes(9).toString("base64url").slice(0, 12);
      user = await User.create({
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash: await bcrypt.hash(temporaryPassword, 12),
      });
    } else if (String(name).trim()) {
      user.name = String(name).trim();
      await user.save();
    }

    const existingMembership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId: user._id,
    });
    if (existingMembership?.role === "Coach" && existingMembership.status === "active") {
      return res.status(409).json({ message: "This person is already a coach in this club" });
    }
    if (existingMembership && ["Club Admin", "Equipment Manager"].includes(existingMembership.role)) {
      return res.status(409).json({ message: "Club admins and equipment managers cannot be reassigned as coaches" });
    }

    await ClubMembership.findOneAndUpdate(
      { clubId: req.params.clubId, userId: user._id },
      { $set: { role: "Coach", status: "active" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    const profile = await MemberProfile.findOneAndUpdate(
      { clubId: req.params.clubId, userId: user._id },
      {
        $set: {
          phone: String(phone).trim(),
          position: String(position).trim() || "Coach",
          bio: String(bio).trim(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );

    res.status(existingMembership ? 200 : 201).json({
      data: {
        membership: { role: "Coach", status: "active" },
        coach: { _id: user._id, name: user.name, email: user.email },
        profile,
        temporaryPassword: temporaryPassword || undefined,
      },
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

router.get("/", requireMainAdminOrClubRole("Club Admin"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.query.status) {
      if (!["pending", "approved", "rejected"].includes(req.query.status)) {
        return res.status(400).json({ message: "Invalid application status" });
      }
      filter.status = req.query.status;
    }
    const applications = await MembershipApplication.find(filter)
      .populate("userId", "name email")
      .sort({ createdAt: -1 });
    res.json({ data: applications });
  } catch (error) {
    next(error);
  }
});

router.patch("/:applicationId", requireMainAdminOrClubRole("Club Admin"), async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected" });
    }

    const result = await reviewMembershipApplication({
      applicationId: req.params.applicationId,
      clubId: req.params.clubId,
      reviewerId: req.user.id,
      status,
      io: req.app.get("io"),
    });

    if (result.error === "not-found") {
      return res.status(404).json({ message: "Membership application not found" });
    }
    if (result.error === "already-reviewed") {
      return res.status(409).json({ message: "Membership application has already been reviewed" });
    }

    return res.json({ data: result.application });
  } catch (error) {
    next(error);
  }
});

export default router;
