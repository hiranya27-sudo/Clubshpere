import cors from "cors";
import express from "express";
import morgan from "morgan";
import mongoose from "mongoose";
import { requireAuth } from "./middleware/auth.js";
import authRoutes from "./modules/auth/auth.routes.js";
import clubRoutes from "./modules/clubs/club.routes.js";
import profileRoutes from "./modules/memberships/profile.routes.js";
import applicationRoutes from "./modules/memberships/application.routes.js";
import announcementRoutes from "./modules/memberships/announcement.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import attendanceRoutes from "./modules/attendance/attendance.routes.js";
import eventRoutes from "./modules/events/event.routes.js";
import trainingRoutes from "./modules/training/training.routes.js";
import equipmentRoutes from "./modules/equipment/equipment.routes.js";

export const createApp = () => {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json());
  app.use(morgan("dev"));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    });
  });

  app.get("/api/auth/session", requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/clubs", clubRoutes);
  app.use("/api/clubs/:clubId/profiles", profileRoutes);
  app.use("/api/clubs/:clubId/membership-applications", applicationRoutes);
  app.use("/api/clubs/:clubId/announcements", announcementRoutes);
  app.use("/api/clubs/:clubId/notifications", notificationRoutes);
  app.use("/api/clubs/:clubId/events/:eventId/attendance", attendanceRoutes);
  app.use("/api/clubs/:clubId/attendance", attendanceRoutes);
  app.use("/api/clubs/:clubId/training-sessions", trainingRoutes);
  app.use("/api/clubs/:clubId/equipment", equipmentRoutes);
  app.use("/api", eventRoutes);

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  });

  return app;
};

export default createApp();
