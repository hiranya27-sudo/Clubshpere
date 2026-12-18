import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Club from "../src/models/Club.js";
import ClubMembership from "../src/models/ClubMembership.js";
import { connectDatabase } from "../src/config/db.js";

describe("ClubSphere Member 1 API", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = "test-secret";
    process.env.MONGO_URI = "mongodb://127.0.0.1:27017/clubsphere_test";
    await connectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Club.deleteMany({}),
      ClubMembership.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("registers and logs in a user", async () => {
    const registration = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });
    expect(registration.statusCode).toBe(201);
    expect(registration.body.data.token).toBeTruthy();

    const login = await request(app).post("/api/auth/login").send({
      email: "test@example.com",
      password: "password123",
    });
    expect(login.statusCode).toBe(200);
  });

  it("creates and protects club CRUD", async () => {
    const registration = await request(app).post("/api/auth/register").send({
      name: "Admin",
      email: "admin@example.com",
      password: "password123",
    });
    const token = registration.body.data.token;

    const created = await request(app)
      .post("/api/clubs")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Blue Cricket", sport: "Cricket" });
    expect(created.statusCode).toBe(201);

    const unauthorized = await request(app).get("/api/clubs");
    expect(unauthorized.statusCode).toBe(401);

    const list = await request(app)
      .get("/api/clubs")
      .set("Authorization", `Bearer ${token}`);
    expect(list.statusCode).toBe(200);
    expect(list.body.data).toHaveLength(1);
  });
});
