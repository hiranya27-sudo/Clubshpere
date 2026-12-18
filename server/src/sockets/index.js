import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import ClubMembership from "../models/ClubMembership.js";

export const clubRoomName = (clubId) => `club:${clubId}`;

export const emitClubEvent = (io, clubId, eventName, payload) => {
  io.to(clubRoomName(clubId)).emit(eventName, payload);
};

export const initSockets = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Unauthorized"));
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      return next();
    } catch {
      return next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("club:join", async (clubId, acknowledge) => {
      if (!mongoose.isValidObjectId(clubId)) {
        socket.emit("error", { message: "Invalid club ID" });
        acknowledge?.({ ok: false, message: "Invalid club ID" });
        return;
      }

      try {
        const membership = await ClubMembership.findOne({
          userId: socket.user.id,
          clubId,
          status: "active",
        });

        if (!membership) {
          socket.emit("error", { message: "Not authorized for this club room" });
          acknowledge?.({ ok: false, message: "Not authorized for this club room" });
          return;
        }

        socket.join(clubRoomName(clubId));
        acknowledge?.({ ok: true, room: clubRoomName(clubId) });
      } catch {
        socket.emit("error", { message: "Unable to authorize club room" });
        acknowledge?.({ ok: false, message: "Unable to authorize club room" });
      }
    });

    socket.on("club:leave", (clubId) => {
      socket.leave(clubRoomName(clubId));
    });
  });
};
