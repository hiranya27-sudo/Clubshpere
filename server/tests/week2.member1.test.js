import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Club from "../src/models/Club.js";
import ClubMembership from "../src/models/ClubMembership.js";
import MemberProfile from "../src/models/MemberProfile.js";
import Notification from "../src/models/Notification.js";
import Event from "../src/models/Event.js";
import EventRegistration from "../src/models/EventRegistration.js";
import Attendance from "../src/models/Attendance.js";
import { connectDatabase } from "../src/config/db.js";

describe("Week 2 Member 1 club switching and isolation", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/clubsphere_week2_member1";
    await connectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Club.deleteMany({}),
      ClubMembership.deleteMany({}),
      MemberProfile.deleteMany({}),
      Notification.deleteMany({}),
      Event.deleteMany({}),
      EventRegistration.deleteMany({}),
      Attendance.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const register = (name, email) =>
    request(app).post("/api/auth/register").send({
      name,
      email,
      password: "password123",
    });

  it("returns the active club context with the database membership role", async () => {
    const admin = await register("Switch Admin", "switch-admin@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Switch Club", sport: "Football" });

    const context = await request(app)
      .get(`/api/clubs/${club.body.data._id}/context`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);

    expect(context.statusCode).toBe(200);
    expect(context.body.data.club._id).toBe(club.body.data._id);
    expect(context.body.data.membership.role).toBe("Club Admin");
  });

  it("denies context, notifications and profile access to an outsider", async () => {
    const admin = await register("Context Owner", "context-owner@example.com");
    const outsider = await register("Context Outsider", "context-outsider@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Private Club", sport: "Rugby" });

    const context = await request(app)
      .get(`/api/clubs/${club.body.data._id}/context`)
      .set("Authorization", `Bearer ${outsider.body.data.token}`);
    const notifications = await request(app)
      .get(`/api/clubs/${club.body.data._id}/notifications`)
      .set("Authorization", `Bearer ${outsider.body.data.token}`);
    const profiles = await request(app)
      .get(`/api/clubs/${club.body.data._id}/profiles`)
      .set("Authorization", `Bearer ${outsider.body.data.token}`);

    expect(context.statusCode).toBe(403);
    expect(notifications.statusCode).toBe(403);
    expect(profiles.statusCode).toBe(403);
  });

  it("rejects suspended memberships and duplicate event registrations/check-ins", async () => {
    const admin = await register("Workflow Admin", "workflow-admin@example.com");
    const member = await register("Workflow Member", "workflow-member@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Workflow Club", sport: "Hockey" });

    await ClubMembership.create({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    const event = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        title: "Workflow Event",
        startAt: "2027-09-10T18:00:00.000Z",
        endAt: "2027-09-10T20:00:00.000Z",
      });

    const firstRegistration = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/registrations`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    const duplicateRegistration = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/registrations`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    const firstCheckIn = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/attendance/check-in`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    const duplicateCheckIn = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/attendance/check-in`)
      .set("Authorization", `Bearer ${member.body.data.token}`);

    expect(firstRegistration.statusCode).toBe(201);
    expect(duplicateRegistration.statusCode).toBe(409);
    expect(firstCheckIn.statusCode).toBe(201);
    expect(duplicateCheckIn.statusCode).toBe(409);

    await ClubMembership.findOneAndUpdate(
      { clubId: club.body.data._id, userId: member.body.data.user.id },
      { $set: { status: "suspended" } }
    );
    const suspendedEvent = await request(app)
      .get(`/api/clubs/${club.body.data._id}/events`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(suspendedEvent.statusCode).toBe(403);
  });
});
