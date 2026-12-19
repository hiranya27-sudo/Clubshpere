import request from "supertest";
<<<<<<< HEAD
import mongoose from "mongoose";
=======
import http from "node:http";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { io as createSocketClient } from "socket.io-client";
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
import app from "../src/app.js";
import Event from "../src/models/Event.js";
import Attendance from "../src/models/Attendance.js";
import User from "../src/models/User.js";
import Club from "../src/models/Club.js";
import ClubMembership from "../src/models/ClubMembership.js";
<<<<<<< HEAD
import { connectDatabase } from "../src/config/db.js";
=======
import TrainingSession from "../src/models/TrainingSession.js";
import TrainingAttendance from "../src/models/TrainingAttendance.js";
import Equipment from "../src/models/Equipment.js";
import EquipmentAllocation from "../src/models/EquipmentAllocation.js";
import { connectDatabase } from "../src/config/db.js";
import { initSockets } from "../src/sockets/index.js";
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

describe("Member 3 events and attendance API", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/clubsphere_member3_test";
    await connectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Club.deleteMany({}),
      ClubMembership.deleteMany({}),
      Event.deleteMany({}),
      Attendance.deleteMany({}),
<<<<<<< HEAD
=======
      TrainingSession.deleteMany({}),
      TrainingAttendance.deleteMany({}),
      Equipment.deleteMany({}),
      EquipmentAllocation.deleteMany({}),
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("creates, lists, updates and deletes a club event", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Event Admin",
      email: "event-admin@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Event Club", sport: "Football" });
    const clubId = club.body.data._id;

    const created = await request(app)
      .post(`/api/clubs/${clubId}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        title: "League Training",
        location: "Main pitch",
        startAt: "2027-01-10T18:00:00.000Z",
        endAt: "2027-01-10T20:00:00.000Z",
      });
    expect(created.statusCode).toBe(201);

    const listed = await request(app)
      .get(`/api/clubs/${clubId}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(listed.statusCode).toBe(200);
    expect(listed.body.data).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/clubs/${clubId}/events/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ status: "completed", location: "Training ground" });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.status).toBe("completed");
  });

  it("allows a club member to check in and records attendance", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Coach",
      email: "coach@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Player",
      email: "player@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Attendance Club", sport: "Hockey" });
    const clubId = club.body.data._id;

    await ClubMembership.create({
      clubId,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    const event = await request(app)
      .post(`/api/clubs/${clubId}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        title: "Practice",
        startAt: "2027-02-10T18:00:00.000Z",
        endAt: "2027-02-10T19:30:00.000Z",
      });

    const checkedIn = await request(app)
      .post(`/api/clubs/${clubId}/events/${event.body.data._id}/attendance/check-in`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(checkedIn.statusCode).toBe(201);
    expect(checkedIn.body.data.status).toBe("present");

    const records = await request(app)
      .get(`/api/clubs/${clubId}/events/${event.body.data._id}/attendance`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(records.statusCode).toBe(200);
    expect(records.body.data).toHaveLength(1);
  });
<<<<<<< HEAD
=======

  it("rejects an event whose end is before its start", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Date Admin",
      email: "date-admin@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Date Club", sport: "Football" });

    const created = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        title: "Invalid event",
        startAt: "2027-03-10T20:00:00.000Z",
        endAt: "2027-03-10T18:00:00.000Z",
      });

    expect(created.statusCode).toBe(400);
  });

  it("broadcasts saved training and QR attendance updates to two authorized clients", async () => {
    const coach = await request(app).post("/api/auth/register").send({
      name: "Live Coach",
      email: "live-coach@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Live Member",
      email: "live-member@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${coach.body.data.token}`)
      .send({ name: "Live Training Club", sport: "Rugby" });
    const clubId = club.body.data._id;
    await ClubMembership.create({
      clubId,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });

    const session = await TrainingSession.create({
      clubId,
      title: "Live practice",
      startAt: "2027-04-10T18:00:00.000Z",
      endAt: "2027-04-10T20:00:00.000Z",
      coachId: coach.body.data.user.id,
      createdBy: coach.body.data.user.id,
    });

    const httpServer = http.createServer(app);
    const socketServer = new Server(httpServer);
    initSockets(socketServer);
    app.set("io", socketServer);
    await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const address = httpServer.address();
    const coachSocket = createSocketClient(`http://127.0.0.1:${address.port}`, {
      auth: { token: coach.body.data.token },
      transports: ["websocket"],
    });
    const memberSocket = createSocketClient(`http://127.0.0.1:${address.port}`, {
      auth: { token: member.body.data.token },
      transports: ["websocket"],
    });
    const waitForConnect = (socket) => new Promise((resolve, reject) => {
      socket.once("connect", resolve);
      socket.once("connect_error", reject);
    });

    try {
      await Promise.all([waitForConnect(coachSocket), waitForConnect(memberSocket)]);
      const joinRoom = (socket) => new Promise((resolve) => socket.emit("club:join", clubId, resolve));
      const joins = await Promise.all([joinRoom(coachSocket), joinRoom(memberSocket)]);
      expect(joins.every((result) => result.ok)).toBe(true);

      const waitForEvent = (socket, eventName) => new Promise((resolve) => socket.once(eventName, resolve));
      const coachTrainingUpdate = waitForEvent(coachSocket, "training:updated");
      const memberTrainingUpdate = waitForEvent(memberSocket, "training:updated");
      const updated = await request(app)
        .patch(`/api/clubs/${clubId}/training-sessions/${session._id}`)
        .set("Authorization", `Bearer ${coach.body.data.token}`)
        .send({ status: "ongoing" });
      expect(updated.statusCode).toBe(200);
      const trainingPayloads = await Promise.all([coachTrainingUpdate, memberTrainingUpdate]);
      expect(trainingPayloads.every((payload) => payload.status === "ongoing")).toBe(true);
      expect((await TrainingSession.findById(session._id)).status).toBe("ongoing");

      const coachAttendance = waitForEvent(coachSocket, "attendance:created");
      const memberAttendance = waitForEvent(memberSocket, "attendance:created");
      const checkedIn = await request(app)
        .post(`/api/clubs/${clubId}/attendance/qr`)
        .set("Authorization", `Bearer ${member.body.data.token}`)
        .send({ sessionId: session._id });
      expect(checkedIn.statusCode).toBe(201);
      const attendancePayloads = await Promise.all([coachAttendance, memberAttendance]);
      expect(attendancePayloads.every((payload) => payload.sessionId.toString() === session._id.toString())).toBe(true);
      expect(await TrainingAttendance.countDocuments({ sessionId: session._id, memberId: member.body.data.user.id })).toBe(1);

      const attendanceSummary = await request(app)
        .get(`/api/clubs/${clubId}/attendance/summary`)
        .set("Authorization", `Bearer ${coach.body.data.token}`);
      expect(attendanceSummary.statusCode).toBe(200);
      expect(attendanceSummary.body.totals).toMatchObject({ sessions: 1, attendees: 1, absent: 0 });

      const equipment = await request(app)
        .post(`/api/clubs/${clubId}/equipment`)
        .set("Authorization", `Bearer ${coach.body.data.token}`)
        .send({ name: "Training cones", category: "Practice", totalQuantity: 6 });
      expect(equipment.statusCode).toBe(201);
      const allocation = await request(app)
        .post(`/api/clubs/${clubId}/equipment/${equipment.body.data._id}/allocations`)
        .set("Authorization", `Bearer ${coach.body.data.token}`)
        .send({ userId: member.body.data.user.id, quantity: 2 });
      expect(allocation.statusCode).toBe(201);
      const stockStats = await request(app)
        .get(`/api/clubs/${clubId}/equipment/stats`)
        .set("Authorization", `Bearer ${coach.body.data.token}`);
      expect(stockStats.body.data).toMatchObject({
        itemCount: 1,
        totalQuantity: 6,
        availableQuantity: 4,
        allocatedQuantity: 2,
        activeAllocations: 1,
      });

      const duplicate = await request(app)
        .post(`/api/clubs/${clubId}/attendance/qr`)
        .set("Authorization", `Bearer ${member.body.data.token}`)
        .send({ sessionId: session._id });
      expect(duplicate.statusCode).toBe(409);
    } finally {
      coachSocket.disconnect();
      memberSocket.disconnect();
      app.set("io", undefined);
      await new Promise((resolve) => socketServer.close(resolve));
    }
  });
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
});
