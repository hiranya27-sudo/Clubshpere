import mongoose from "mongoose";

const fixtureSchema = new mongoose.Schema(
  {
    round: { type: String, trim: true, default: "" },
    teamA: { type: String, required: true, trim: true },
    teamB: { type: String, required: true, trim: true },
    scheduledAt: { type: Date, required: true },
    venue: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled"],
      default: "scheduled",
    },
  },
  { _id: true }
);

const eventSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    category: { type: String, required: true, trim: true, default: "Other" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    startAt: { type: Date },
    endAt: { type: Date },
    venue: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    capacity: { type: Number, min: 1 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["draft", "published", "scheduled", "ongoing", "cancelled", "completed"],
      default: "scheduled",
    },
    fixtures: { type: [fixtureSchema], default: [] },
  },
  { timestamps: true }
);

eventSchema.index({ clubId: 1, startDate: 1 });
eventSchema.pre("validate", function validateDateRange() {
  if (!this.startDate && this.startAt) this.startDate = this.startAt;
  if (!this.endDate && this.endAt) this.endDate = this.endAt;
  if (!this.startAt && this.startDate) this.startAt = this.startDate;
  if (!this.endAt && this.endDate) this.endAt = this.endDate;
  if (!this.venue && this.location) this.venue = this.location;
  if (!this.location && this.venue) this.location = this.venue;
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate("endDate", "End date must be after the start date");
  }
});

export default mongoose.model("Event", eventSchema);
