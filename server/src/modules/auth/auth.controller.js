import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/User.js";
import ClubMembership from "../../models/ClubMembership.js";
import { isMainAdmin } from "../../middleware/auth.js";

const signToken = (user) => jwt.sign(
  { id: user._id.toString(), email: user.email },
  process.env.JWT_SECRET || "development-secret",
  { expiresIn: "7d" },
);

const presentUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  isMainAdmin: isMainAdmin({ id: user._id.toString() }),
});

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ message: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({
      data: { token: signToken(user), user: presentUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    res.json({
      data: { token: signToken(user), user: presentUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const [user, memberships] = await Promise.all([
      User.findById(req.user.id).select("name email"),
      ClubMembership.find({ userId: req.user.id, status: "active" }).populate("clubId", "name"),
    ]);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({
      data: {
        user: { ...user.toObject(), isMainAdmin: isMainAdmin(req.user) },
        memberships,
      },
    });
  } catch (error) {
    next(error);
  }
};
