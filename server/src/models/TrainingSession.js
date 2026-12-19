import mongoose from "mongoose";

const trainingSessionSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, default: "", trim: true, maxlength: 200 },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    coachId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["scheduled", "ongoing", "completed", "cancelled"],
      default: "scheduled",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

trainingSessionSchema.index({ clubId:  1, startAt: 1 });
trainingSessionSchema.pre("validate", function validateDateRange() {
  if (this.startAt && this.endAt && this.endAt < this.startAt) {
    this.invalidate("endAt", "End date must be after the start date");
  }
});

export default mongoose.model("TrainingSession", trainingSessionSchema);
