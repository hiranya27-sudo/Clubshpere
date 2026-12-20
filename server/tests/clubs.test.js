import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app.js";
import { isMainAdmin } from "../src/middleware/auth.js";
import ClubMembership from "../src/models/ClubMembership.js";

const secret = "clubs_test_secret";
const clubId = "507f191e810c19729de860ea";
const userId = "507f1f77bcf86cd799439011";
const mainAdminId = "507f191e810c19729de860eb";
process.env.JWT_SECRET = secret;

const tokenFor = (payload) => jwt.sign(payload, secret);

test("main admin recognition does not treat club roles as global admin roles", () => {
  assert.equal(isMainAdmin({ role: "Admin" }), true);
  assert.equal(isMainAdmin({ role: "Main Admin" }), true);
  assert.equal(isMainAdmin({ isMainAdmin: true }), true);
  assert.equal(isMainAdmin({ role: "Club Admin" }), false);
  assert.equal(isMainAdmin({ role: "Member" }), false);
});

test("the configured main admin remains the same account", (t) => {
  const originalMainAdminId = process.env.MAIN_ADMIN_USER_ID;
  process.env.MAIN_ADMIN_USER_ID = userId;
  t.after(() => {
    if (originalMainAdminId === undefined) {
      delete process.env.MAIN_ADMIN_USER_ID;
    } else {
      process.env.MAIN_ADMIN_USER_ID = originalMainAdminId;
    }
  });

  assert.equal(isMainAdmin({ id: userId }), true);
  assert.equal(isMainAdmin({ id: clubId }), false);
});

test("main admin can promote an active member in only the requested club", async (t) => {
  const originalFindOneAndUpdate = ClubMembership.findOneAndUpdate;
  const originalMainAdminId = process.env.MAIN_ADMIN_USER_ID;
  let update;
  process.env.MAIN_ADMIN_USER_ID = mainAdminId;
  ClubMembership.findOneAndUpdate = async (...args) => {
    update = args;
    return { clubId, userId, role: "Club Admin" };
  };
  t.after(() => {
    ClubMembership.findOneAndUpdate = originalFindOneAndUpdate;
    if (originalMainAdminId === undefined) {
      delete process.env.MAIN_ADMIN_USER_ID;
    } else {
      process.env.MAIN_ADMIN_USER_ID = originalMainAdminId;
    }
  });

  const response = await request(createApp())
    .post(`/api/clubs/${clubId}/admins`)
    .set("Authorization", `Bearer ${tokenFor({ id: mainAdminId, email: "main@example.test" })}`)
    .send({ userId });

  assert.equal(response.status, 200);
  assert.equal(response.body.membership.role, "Club Admin");
  assert.deepEqual(update[0], { clubId, userId, status: "active" });
  assert.deepEqual(update[1], { $set: { role: "Club Admin" } });
});

test("a non-main-admin cannot manage club admins", async (t) => {
  const originalFindOneAndUpdate = ClubMembership.findOneAndUpdate;
  ClubMembership.findOneAndUpdate = async () => {
    assert.fail("membership must not be changed");
  };
  t.after(() => {
    ClubMembership.findOneAndUpdate = originalFindOneAndUpdate;
  });

  const response = await request(createApp())
    .post(`/api/clubs/${clubId}/admins`)
    .set("Authorization", `Bearer ${tokenFor({ id: userId, role: "Club Admin" })}`)
    .send({ userId });

  assert.equal(response.status, 403);
});

test("club admin promotion requires a valid existing member ID", async () => {
  const response = await request(createApp())
    .post(`/api/clubs/${clubId}/admins`)
    .set("Authorization", `Bearer ${tokenFor({ id: "main", isMainAdmin: true })}`)
    .send({ userId: "not-an-object-id" });

  assert.equal(response.status, 400);
});

test("main admin can remove the club admin role without changing other club memberships", async (t) => {
  const originalFindOneAndUpdate = ClubMembership.findOneAndUpdate;
  let update;
  ClubMembership.findOneAndUpdate = async (...args) => {
    update = args;
    return { clubId, userId, role: "Member" };
  };
  t.after(() => {
    ClubMembership.findOneAndUpdate = originalFindOneAndUpdate;
  });

  const response = await request(createApp())
    .delete(`/api/clubs/${clubId}/admins/${userId}`)
    .set("Authorization", `Bearer ${tokenFor({ id: "main", role: "Main Admin" })}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.membership.role, "Member");
  assert.deepEqual(update[0], { clubId, userId, role: "Club Admin", status: "active" });
  assert.deepEqual(update[1], { $set: { role: "Member" } });
});
