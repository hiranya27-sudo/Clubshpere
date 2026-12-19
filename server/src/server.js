import "dotenv/config";
<<<<<<< HEAD
import app from "./app.js";
import { connectDatabase } from "./config/db.js";

const port = process.env.PORT || 5000;

connectDatabase()
  .then(() => {
    app.listen(port, "0.0.0.0", () => {
      console.log(`ClubSphere API listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
    process.exit(1);
  });
=======
import http from "node:http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import app from "./app.js";
import { initSockets } from "./sockets/index.js";

const port = Number(process.env.PORT || 5000);
const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/clubsphere";

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

initSockets(io);
app.set("io", io);

await mongoose.connect(mongoUri);
httpServer.listen(port, "0.0.0.0", () => {
  console.log(`ClubSphere API listening on port ${port}`);
});

const shutdown = async (signal) => {
  console.log(`${signal} received; shutting down`);
  io.close();
  httpServer.close();
  await mongoose.disconnect();
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
