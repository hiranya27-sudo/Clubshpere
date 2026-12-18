import mongoose from "mongoose";

const trainingSessionSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    location: { type: String, default: "", trim: true, maxlength: 200 },
    coachId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["scheduled", "ongoing", "completed", "cancelled"],
      default: "scheduled",
    },
    qrCode: { type: String, default: null, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

trainingSessionSchema.index({ clubId: 1, startAt: 1 });
trainingSessionSchema.pre("validate", function validateDateRange() {
  if (this.endAt && this.startAt && this.endAt < this.startAt) {
    this.invalidate("endAt", "End date must be after the start date");
  }
});

export default mongoose.model("TrainingSession", trainingSessionSchema);
