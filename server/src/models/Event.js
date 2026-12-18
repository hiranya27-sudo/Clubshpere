import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    category: { type: String, default: "General", trim: true, maxlength: 100 },
    maxParticipants: { type: Number, min: 1, default: null },
    registrationDeadline: { type: Date, default: null },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["scheduled", "ongoing", "completed", "cancelled"],
      default: "scheduled",
    },
  },
  { timestamps: true }
);

eventSchema.index({ clubId: 1, startAt: 1 });
eventSchema.pre("validate", function validateDateRange() {
  if (this.endAt < this.startAt) {
    this.invalidate("endAt", "End date must be after the start date");
  }
});

export default mongoose.model("Event", eventSchema);
