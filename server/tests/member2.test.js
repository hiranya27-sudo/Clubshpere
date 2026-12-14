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
import { connectDatabase } from "../src/config/db.js";

describe("Member 2 membership and communication API", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/clubsphere_member2_test";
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
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("creates and updates a club-scoped member profile", async () => {
    const registration = await request(app).post("/api/auth/register").send({
      name: "Profile Member",
      email: "profile@example.com",
      password: "password123",
    });
    const token = registration.body.data.token;

    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Member Club", sport: "Football" });
    const clubId = club.body.data._id;

    const created = await request(app)
      .post(`/api/clubs/${clubId}/profiles`)
      .set("Authorization", `Bearer ${token}`)
      .send({ position: "Goalkeeper", jerseyNumber: 1, phone: "+44 1234 567890", bio: "Club member" });
    expect(created.statusCode).toBe(201);

    const listed = await request(app)
      .get(`/api/clubs/${clubId}/profiles`)
      .set("Authorization", `Bearer ${token}`);
    expect(listed.statusCode).toBe(200);
    expect(listed.body.data).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/clubs/${clubId}/profiles/${created.body.data._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ position: "Captain", jerseyNumber: 7 });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.position).toBe("Captain");
  });

  it("denies profile access to a member outside the club", async () => {
    const ownerResult = await request(app).post("/api/auth/register").send({
      name: "Club Owner",
      email: "owner@example.com",
      password: "password123",
    });
    const outsiderResult = await request(app).post("/api/auth/register").send({
      name: "Outsider",
      email: "outsider@example.com",
      password: "password123",
    });

    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${ownerResult.body.data.token}`)
      .send({ name: "Private Club", sport: "Rugby" });

    const denied = await request(app)
      .get(`/api/clubs/${club.body.data._id}/profiles`)
      .set("Authorization", `Bearer ${outsiderResult.body.data.token}`);
    expect(denied.statusCode).toBe(403);
  });

  it("submits a membership application and creates a membership when approved", async () => {
    const adminResult = await request(app).post("/api/auth/register").send({
      name: "Admin",
      email: "admin@example.com",
      password: "password123",
    });
    const memberResult = await request(app).post("/api/auth/register").send({
      name: "Applicant",
      email: "applicant@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${adminResult.body.data.token}`)
      .send({ name: "Application Club", sport: "Tennis" });
    const clubId = club.body.data._id;

    const submitted = await request(app)
      .post(`/api/clubs/${clubId}/membership-applications`)
      .set("Authorization", `Bearer ${memberResult.body.data.token}`)
      .send({ message: "I would like to join" });
    expect(submitted.statusCode).toBe(201);

    const approved = await request(app)
      .patch(`/api/clubs/${clubId}/membership-applications/${submitted.body.data._id}`)
      .set("Authorization", `Bearer ${adminResult.body.data.token}`)
      .send({ status: "approved" });
    expect(approved.statusCode).toBe(200);

    const membership = await ClubMembership.findOne({
      clubId,
      userId: memberResult.body.data.user.id,
    });
    expect(membership).not.toBeNull();
    expect(membership.status).toBe("active");
  });
});
