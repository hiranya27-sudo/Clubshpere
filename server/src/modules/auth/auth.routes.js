<<<<<<< HEAD
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email, passwordHash });
    const token = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.status(201).json({
      data: { token, user: { id: user._id, name: user.name, email: user.email } },
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({
      data: { token, user: { id: user._id, name: user.name, email: user.email } },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const [user, memberships] = await Promise.all([
      User.findById(req.user.id),
      ClubMembership.find({ userId: req.user.id, status: "active" }).populate("clubId", "name sport"),
    ]);
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      data: {
        user: { id: user._id, name: user.name, email: user.email },
        memberships,
      },
    });
  } catch (error) {
    next(error);
  }
});
=======
import express from "express";
import { login, me, register } from "./auth.controller.js";
import { requireAuth } from "../../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, me);
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

export default router;
