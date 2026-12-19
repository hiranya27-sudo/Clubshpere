import mongoose from "mongoose";
import Event from "../src/models/Event.js";
import EventRegistration from "../src/models/EventRegistration.js";
import CompetitionResult from "../src/models/CompetitionResult.js";

describe("Member 4 event schemas", () => {
  it("requires clubId and core event fields", () => {
    expect(Event.schema.path("clubId").isRequired).toBe(true);
    expect(Event.schema.path("title").isRequired).toBe(true);
    expect(Event.schema.path("category").isRequired).toBe(true);
  });

  it("defines a compound unique eventId/memberId registration index", () => {
    const registrationIndex = EventRegistration.schema.indexes()
      .find(([fields, _options]) => fields.eventId === 1 && fields.memberId === 1);
    expect(registrationIndex).toBeDefined();
    expect(registrationIndex[1].unique).toBe(true);
  });

  it("scopes competition results to an event and club", () => {
    expect(CompetitionResult.schema.path("clubId").isRequired).toBe(true);
    expect(CompetitionResult.schema.path("eventId").isRequired).toBe(true);
  });

  it("rejects an event whose end date is before its start date", async () => {
    const event = new Event({
      clubId: new mongoose.Types.ObjectId(),
      title: "Invalid dates",
      category: "Football",
      startDate: new Date("2027-03-02"),
      endDate: new Date("2027-03-01"),
    });
    await expect(event.validate()).rejects.toThrow("End date");
  });
});
