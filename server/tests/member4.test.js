import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import Event from "../src/models/Event.js";
import EventRegistration from "../src/models/EventRegistration.js";
import CompetitionResult from "../src/models/CompetitionResult.js";
import User from "../src/models/User.js";
import Club from "../src/models/Club.js";
import ClubMembership from "../src/models/ClubMembership.js";
import { connectDatabase } from "../src/config/db.js";

describe("Member 4 events and tournament API", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/clubsphere_member4_test";
    await connectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Club.deleteMany({}),
      ClubMembership.deleteMany({}),
      Event.deleteMany({}),
      EventRegistration.deleteMany({}),
      CompetitionResult.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("creates, lists, updates and deletes club-scoped events", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Event Admin",
      email: "member4-admin@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Tournament Club", sport: "Football" });

    const created = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({
        title: "Summer Cup",
        category: "Tournament",
        location: "Main Stadium",
        startAt: "2027-05-10T10:00:00.000Z",
        endAt: "2027-05-10T16:00:00.000Z",
      });
    expect(created.statusCode).toBe(201);

    const listed = await request(app)
      .get(`/api/clubs/${club.body.data._id}/events`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(listed.statusCode).toBe(200);
    expect(listed.body.data).toHaveLength(1);

    const detail = await request(app)
      .get(`/api/clubs/${club.body.data._id}/events/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(detail.statusCode).toBe(200);
    expect(detail.body.data.category).toBe("Tournament");

    const updated = await request(app)
      .patch(`/api/clubs/${club.body.data._id}/events/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ status: "completed", location: "Final Stadium" });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.location).toBe("Final Stadium");

    const deleted = await request(app)
      .delete(`/api/clubs/${club.body.data._id}/events/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(deleted.statusCode).toBe(204);
  });

  it("registers a club member for an event", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Tournament Admin",
      email: "member4-tournament@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Tournament Member",
      email: "member4-player@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Registration Club", sport: "Basketball" });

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
        title: "League",
        startAt: "2027-06-10T10:00:00.000Z",
        endAt: "2027-06-10T12:00:00.000Z",
      });

    const registration = await request(app)
      .post(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/registrations`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(registration.statusCode).toBe(201);

    const registrations = await request(app)
      .get(`/api/clubs/${club.body.data._id}/events/${event.body.data._id}/registrations`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(registrations.statusCode).toBe(200);
    expect(registrations.body.data).toHaveLength(1);
  });
});
