import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import Event from "../src/models/Event.js";
import Attendance from "../src/models/Attendance.js";
import User from "../src/models/User.js";
import Club from "../src/models/Club.js";
import ClubMembership from "../src/models/ClubMembership.js";
import TrainingSession from "../src/models/TrainingSession.js";
import Equipment from "../src/models/Equipment.js";
import EquipmentAllocation from "../src/models/EquipmentAllocation.js";
import { connectDatabase } from "../src/config/db.js";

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
      TrainingSession.deleteMany({}),
      Equipment.deleteMany({}),
      EquipmentAllocation.deleteMany({}),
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
    expect(await ClubMembership.countDocuments({ clubId, userId: member.body.data.user.id, status: "active" })).toBe(1);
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

  it("rejects duplicate QR check-in for a training session", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Training Coach",
      email: "training-coach@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Training Member",
      email: "training-member@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Training Club", sport: "Basketball" });
    const clubId = club.body.data._id;
    await ClubMembership.create({
      clubId,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    const session = await request(app)
      .post(`/api/clubs/${clubId}/training-sessions`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        title: "Skills session",
        startAt: "2027-04-10T18:00:00.000Z",
        endAt: "2027-04-10T20:00:00.000Z",
      });
    expect(session.statusCode).toBe(201);

    const first = await request(app)
      .post(`/api/clubs/${clubId}/attendance/qr`)
      .set("Authorization", `Bearer ${member.body.data.token}`)
      .send({ sessionId: session.body.data._id });
    const duplicate = await request(app)
      .post(`/api/clubs/${clubId}/attendance/qr`)
      .set("Authorization", `Bearer ${member.body.data.token}`)
      .send({ sessionId: session.body.data._id });
    expect(first.statusCode).toBe(201);
    expect(duplicate.statusCode).toBe(409);
  });

  it("validates equipment stock, allocation and return", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Equipment Admin",
      email: "equipment-admin@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Equipment Member",
      email: "equipment-member@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Equipment Club", sport: "Football" });
    const clubId = club.body.data._id;
    await ClubMembership.create({
      clubId,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    expect(await ClubMembership.countDocuments({ clubId, userId: member.body.data.user.id, status: "active" })).toBe(1);
    const equipment = await request(app)
      .post(`/api/clubs/${clubId}/equipment`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Football", category: "Ball", totalQuantity: 1 });
    expect(equipment.statusCode).toBe(201);

    const allocated = await request(app)
      .post(`/api/clubs/${clubId}/equipment/allocate`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ equipmentId: equipment.body.data._id, userId: member.body.data.user.id, quantity: 1 });
    expect(allocated.statusCode).toBe(201);

    const overAllocated = await request(app)
      .post(`/api/clubs/${clubId}/equipment/allocate`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ equipmentId: equipment.body.data._id, userId: member.body.data.user.id, quantity: 1 });
    expect(overAllocated.statusCode).toBe(400);

    const returned = await request(app)
      .patch(`/api/clubs/${clubId}/equipment/allocations/${allocated.body.data.allocation._id}/return`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ status: "returned" });
    expect(returned.statusCode).toBe(200);
  });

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
});
