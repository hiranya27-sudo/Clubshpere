import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import http from "node:http";
import { Server } from "socket.io";
import { initSockets } from "./sockets/index.js";

const port = Number(process.env.PORT || 5000);
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

initSockets(io);
app.set("io", io);

connectDatabase()
  .then(() => {
    httpServer.listen(port, "0.0.0.0", () => {
      console.log(`ClubSphere API listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
    process.exit(1);
  });

const shutdown = async (signal) => {
  console.log(`${signal} received; shutting down`);
  io.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
