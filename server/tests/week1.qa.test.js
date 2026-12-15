import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Club from "../src/models/Club.js";
import ClubMembership from "../src/models/ClubMembership.js";
import MemberProfile from "../src/models/MemberProfile.js";
import MembershipApplication from "../src/models/MembershipApplication.js";
import Announcement from "../src/models/Announcement.js";
import Notification from "../src/models/Notification.js";
import Event from "../src/models/Event.js";
import EventRegistration from "../src/models/EventRegistration.js";
import CompetitionResult from "../src/models/CompetitionResult.js";
import Attendance from "../src/models/Attendance.js";
import { connectDatabase } from "../src/config/db.js";

describe("Week 1 QA smoke and integration tests", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/clubsphere_week1_qa";
    await connectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Club.deleteMany({}),
      ClubMembership.deleteMany({}),
      MemberProfile.deleteMany({}),
      MembershipApplication.deleteMany({}),
      Announcement.deleteMany({}),
      Notification.deleteMany({}),
      Event.deleteMany({}),
      EventRegistration.deleteMany({}),
      CompetitionResult.deleteMany({}),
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

  it("QA-AUTH-01: rejects unauthenticated CRUD and accepts register/login", async () => {
    const blocked = await request(app).get("/api/clubs");
    expect(blocked.statusCode).toBe(401);

    const registered = await register("QA Admin", "qa-admin@example.com");
    expect(registered.statusCode).toBe(201);
    expect(registered.body.data.token).toBeTruthy();

    const login = await request(app).post("/api/auth/login").send({
      email: "qa-admin@example.com",
      password: "password123",
    });
    expect(login.statusCode).toBe(200);
  });

  it("QA-RBAC-01: blocks an outsider from club-scoped profile data", async () => {
    const admin = await register("QA Club Owner", "qa-owner@example.com");
    const outsider = await register("QA Outsider", "qa-outsider@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "QA Club", sport: "Football" });

    const denied = await request(app)
      .get(`/api/clubs/${club.body.data._id}/profiles`)
      .set("Authorization", `Bearer ${outsider.body.data.token}`);

    expect(club.statusCode).toBe(201);
    expect(denied.statusCode).toBe(403);
  });

  it("QA-M2-01: creates and updates a club member profile", async () => {
    const admin = await register("QA Profile Admin", "qa-profile-admin@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Profile QA Club", sport: "Hockey" });

    const created = await request(app)
      .post(`/api/clubs/${club.body.data._id}/profiles`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ position: "Goalkeeper", jerseyNumber: 1, bio: "QA profile" });
    expect(created.statusCode).toBe(201);

    const updated = await request(app)
      .patch(`/api/clubs/${club.body.data._id}/profiles/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ position: "Captain", jerseyNumber: 7 });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.position).toBe("Captain");
  });

  it("QA-M3-01: creates an event and records member attendance", async () => {
    const admin = await register("QA Coach", "qa-coach@example.com");
    const member = await register("QA Player", "qa-player@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Training QA Club", sport: "Cricket" });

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
        title: "QA Training",
        startAt: "2027-07-10T18:00:00.000Z",
        endAt: "2027-07-10T20:00:00.000Z",
      });
    expect(event.statusCode).toBe(201);

    const checkIn = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/attendance/check-in`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(checkIn.statusCode).toBe(201);
    expect(checkIn.body.data.status).toBe("present");

    const attendance = await request(app)
      .get(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/attendance`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(attendance.statusCode).toBe(200);
    expect(attendance.body.data).toHaveLength(1);
  });

  it("QA-M4-01: completes event CRUD and member registration", async () => {
    const admin = await register("QA Event Admin", "qa-event-admin@example.com");
    const member = await register("QA Participant", "qa-participant@example.com");
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Tournament QA Club", sport: "Basketball" });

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
        title: "QA Cup",
        category: "Tournament",
        startAt: "2027-08-10T09:00:00.000Z",
        endAt: "2027-08-10T15:00:00.000Z",
      });
    expect(event.statusCode).toBe(201);

    const detail = await request(app)
      .get(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(detail.statusCode).toBe(200);

    const registration = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/registrations`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(registration.statusCode).toBe(201);

    const updated = await request(app)
      .patch(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ status: "completed" });
    expect(updated.statusCode).toBe(200);
  });
});
