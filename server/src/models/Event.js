import mongoose from "mongoose";

const fixtureSchema = new mongoose.Schema({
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
}, { _id: true });

const eventSchema = new mongoose.Schema({
  clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  category: { type: String, required: true, trim: true, default: "Other" },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  venue: { type: String, trim: true, default: "" },
  capacity: { type: Number, min: 1 },
  status: {
    type: String,
    enum: ["draft", "published", "cancelled", "completed"],
    default: "draft",
  },
  fixtures: { type: [fixtureSchema], default: [] },
}, { timestamps: true });

eventSchema.pre("validate", function validateDates(next) {
  if (this.endDate < this.startDate) {
    next(new Error("End date must not be before start date"));
    return;
  }
  next();
});

export default mongoose.model("Event", eventSchema);
