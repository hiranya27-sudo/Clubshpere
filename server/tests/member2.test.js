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
import Equipment from "../src/models/Equipment.js";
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
      Equipment.deleteMany({}),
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

  it("lets a club admin edit another member profile", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Profile Admin",
      email: "profile-admin@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Profile Member",
      email: "profile-member@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Profile Edit Club", sport: "Badminton" });
    await ClubMembership.create({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    const profile = await MemberProfile.create({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      position: "Singles",
    });

    const updated = await request(app)
      .patch(`/api/clubs/${club.body.data._id}/profiles/${profile._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ position: "Captain", jerseyNumber: 9, bio: "Updated by admin" });

    expect(updated.statusCode).toBe(200);
    expect(updated.body.data).toMatchObject({
      position: "Captain",
      jerseyNumber: 9,
      bio: "Updated by admin",
    });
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

  it("allows only club admins to add equipment and exposes quantities to active members", async () => {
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
    await ClubMembership.create({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });

    const denied = await request(app)
      .post(`/api/clubs/${club.body.data._id}/equipment`)
      .set("Authorization", `Bearer ${member.body.data.token}`)
      .send({ name: "Football balls", category: "Balls", totalQuantity: 12 });
    expect(denied.statusCode).toBe(403);

    const added = await request(app)
      .post(`/api/clubs/${club.body.data._id}/equipment`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Football balls", category: "Balls", totalQuantity: 12 });
    expect(added.statusCode).toBe(201);

    const inventory = await request(app)
      .get(`/api/clubs/${club.body.data._id}/equipment`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(inventory.statusCode).toBe(200);
    expect(inventory.body.data[0]).toMatchObject({
      name: "Football balls",
      totalQuantity: 12,
      availableQuantity: 12,
    });
  });

  it("provides a separate club coach roster and lets a club admin assign coaches", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Coach Admin",
      email: "coach-admin@example.com",
      password: "password123",
    });
    const coach = await request(app).post("/api/auth/register").send({
      name: "Assigned Coach",
      email: "assigned-coach@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Coach Viewer",
      email: "coach-viewer@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Taekwondo Club", sport: "Taekwondo" });
    const coachMembership = await ClubMembership.create({
      clubId: club.body.data._id,
      userId: coach.body.data.user.id,
      role: "Member",
      status: "active",
    });
    await ClubMembership.create({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    await MemberProfile.create({
      clubId: club.body.data._id,
      userId: coach.body.data.user.id,
      position: "Poomsae coach",
      bio: "Taekwondo coach",
    });

    const assigned = await request(app)
      .patch(`/api/clubs/${club.body.data._id}/membership-applications/members/${coachMembership._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ role: "Coach" });
    expect(assigned.statusCode).toBe(200);

    const roster = await request(app)
      .get(`/api/clubs/${club.body.data._id}/membership-applications/coaches`)
      .set("Authorization", `Bearer ${member.body.data.token}`);
    expect(roster.statusCode).toBe(200);
    expect(roster.body.data).toHaveLength(1);
    expect(roster.body.data[0].profile).toMatchObject({
      position: "Poomsae coach",
      bio: "Taekwondo coach",
    });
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

  it("allows the main admin to approve an application once and immediately activate membership", async () => {
    const mainAdmin = await request(app).post("/api/auth/register").send({
      name: "Main Admin",
      email: "main-admin@example.com",
      password: "password123",
    });
    const clubAdmin = await request(app).post("/api/auth/register").send({
      name: "Club Admin",
      email: "club-admin@example.com",
      password: "password123",
    });
    const applicant = await request(app).post("/api/auth/register").send({
      name: "Applicant",
      email: "main-admin-approved@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${clubAdmin.body.data.token}`)
      .send({ name: "Main Admin Approval Club", sport: "Basketball" });
    const clubId = club.body.data._id;
    const submitted = await request(app)
      .post(`/api/clubs/${clubId}/membership-applications`)
      .set("Authorization", `Bearer ${applicant.body.data.token}`)
      .send({ message: "Please approve my membership" });

    expect(await ClubMembership.findOne({
      clubId,
      userId: mainAdmin.body.data.user.id,
    })).toBeNull();

    const originalMainAdminId = process.env.MAIN_ADMIN_USER_ID;
    process.env.MAIN_ADMIN_USER_ID = mainAdmin.body.data.user.id;
    try {
      const login = await request(app).post("/api/auth/login").send({
        email: "main-admin@example.com",
        password: "password123",
      });
      expect(login.body.data.user.isMainAdmin).toBe(true);

      const queue = await request(app)
        .get("/api/admin/membership-applications")
        .set("Authorization", `Bearer ${login.body.data.token}`);
      expect(queue.statusCode).toBe(200);
      expect(queue.body.data.some((application) => application._id === submitted.body.data._id)).toBe(true);

      const approved = await request(app)
        .patch(`/api/admin/membership-applications/${submitted.body.data._id}`)
        .set("Authorization", `Bearer ${login.body.data.token}`)
        .send({ status: "approved" });
      expect(approved.statusCode).toBe(200);
      expect(approved.body.data.status).toBe("approved");

      const membership = await ClubMembership.findOne({
        clubId,
        userId: applicant.body.data.user.id,
      });
      expect(membership).not.toBeNull();
      expect(membership.status).toBe("active");

      const secondApproval = await request(app)
        .patch(`/api/admin/membership-applications/${submitted.body.data._id}`)
        .set("Authorization", `Bearer ${login.body.data.token}`)
        .send({ status: "approved" });
      expect(secondApproval.statusCode).toBe(409);
    } finally {
      if (originalMainAdminId === undefined) {
        delete process.env.MAIN_ADMIN_USER_ID;
      } else {
        process.env.MAIN_ADMIN_USER_ID = originalMainAdminId;
      }
    }
  });

  it("searches and paginates profiles and suspends or changes a member", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Member Admin",
      email: "member-admin@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Search Member",
      email: "search-member@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Search Club", sport: "Football" });
    const clubId = club.body.data._id;

    await ClubMembership.create({
      clubId,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });
    await MemberProfile.create({
      clubId,
      userId: member.body.data.user.id,
      position: "Striker",
    });

    const searched = await request(app)
      .get(`/api/clubs/${clubId}/profiles?search=Search&position=Striker&page=1&limit=5`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(searched.statusCode).toBe(200);
    expect(searched.body.data).toHaveLength(1);
    expect(searched.body.meta.total).toBe(1);

    const members = await request(app)
      .get(`/api/clubs/${clubId}/membership-applications/members?search=Search&status=active`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(members.statusCode).toBe(200);
    expect(members.body.data).toHaveLength(1);

    const suspended = await request(app)
      .patch(`/api/clubs/${clubId}/membership-applications/members/${members.body.data[0]._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ status: "suspended", role: "Coach" });
    expect(suspended.statusCode).toBe(200);
    expect(suspended.body.data.status).toBe("suspended");
    expect(suspended.body.data.role).toBe("Coach");
  });

  it("creates, updates and deletes announcements with notifications", async () => {
    const admin = await request(app).post("/api/auth/register").send({
      name: "Announcement Admin",
      email: "announcement-admin@example.com",
      password: "password123",
    });
    const member = await request(app).post("/api/auth/register").send({
      name: "Announcement Member",
      email: "announcement-member@example.com",
      password: "password123",
    });
    const club = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ name: "Announcement Club", sport: "Cricket" });
    await ClubMembership.create({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      role: "Member",
      status: "active",
    });

    const created = await request(app)
      .post(`/api/clubs/${club.body.data._id}/announcements`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ title: "Match update", content: "The match starts at 6 PM." });
    expect(created.statusCode).toBe(201);

    const notification = await Notification.findOne({
      clubId: club.body.data._id,
      userId: member.body.data.user.id,
      type: "announcement",
    });
    expect(notification).not.toBeNull();

    const updated = await request(app)
      .patch(`/api/clubs/${club.body.data._id}/announcements/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`)
      .send({ title: "Updated match update" });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.title).toBe("Updated match update");

    const deleted = await request(app)
      .delete(`/api/clubs/${club.body.data._id}/announcements/${created.body.data._id}`)
      .set("Authorization", `Bearer ${admin.body.data.token}`);
    expect(deleted.statusCode).toBe(204);
  });
});
