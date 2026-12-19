import { Router } from "express";
import { login, me, register } from "./auth.controller.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, me);
router.get("/session", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
