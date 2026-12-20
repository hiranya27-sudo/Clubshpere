import cors from "cors";
import express from "express";
import morgan from "morgan";
import mongoose from "mongoose";
import { requireAuth } from "./middleware/auth.js";
import clubRoutes from "./modules/clubs/routes.js";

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

  app.use("/api/clubs", clubRoutes);

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  });

  return app;
};

export default createApp();
