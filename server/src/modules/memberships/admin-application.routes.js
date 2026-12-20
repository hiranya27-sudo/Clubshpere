import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requireMainAdmin } from "../../middleware/auth.js";
import MembershipApplication from "../../models/MembershipApplication.js";
import { reviewMembershipApplication } from "./application-review.js";

const router = Router();

router.use(requireAuth, requireMainAdmin);

router.get("/", async (req, res, next) => {
  try {
    const status = req.query.status || "pending";
    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid application status" });
    }

    const applications = await MembershipApplication.find({ status })
      .populate("userId", "name email")
      .populate("clubId", "name sport")
      .sort({ createdAt: -1 });
    return res.json({ data: applications });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:applicationId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.applicationId)) {
      return res.status(400).json({ message: "Invalid application ID" });
    }

    const status = req.body?.status;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected" });
    }

    const result = await reviewMembershipApplication({
      applicationId: req.params.applicationId,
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
    return next(error);
  }
});

export default router;
