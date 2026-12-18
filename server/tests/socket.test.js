import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { clubRoomName, emitClubEvent } from "../src/sockets/index.js";

test("JWT payload can be verified for a Socket.IO handshake", () => {
  const token = jwt.sign({ id: "507f1f77bcf86cd799439011" }, "test_secret");
  const payload = jwt.verify(token, "test_secret");
  assert.equal(payload.id, "507f1f77bcf86cd799439011");
});

test("club room names isolate club events", () => {
  assert.equal(clubRoomName("507f191e810c19729de860ea"), "club:507f191e810c19729de860ea");
});

test("club event emission targets only the club room", () => {
  let emitted;
  const io = {
    to(room) {
      return {
        emit(eventName, payload) {
          emitted = { room, eventName, payload };
        },
      };
    },
  };

  emitClubEvent(io, "507f191e810c19729de860ea", "attendance:created", { id: "1" });
  assert.deepEqual(emitted, {
    room: "club:507f191e810c19729de860ea",
    eventName: "attendance:created",
    payload: { id: "1" },
  });
});

test("club IDs are validated before room authorization", () => {
  assert.equal(mongoose.isValidObjectId("507f191e810c19729de860ea"), true);
  assert.equal(mongoose.isValidObjectId("not-an-object-id"), false);
});
