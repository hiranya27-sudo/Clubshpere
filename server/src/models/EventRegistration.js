import mongoose from "mongoose";

const eventRegistrationSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["registered", "cancelled", "waitlisted"],
      default: "registered",
    },
  },
  { timestamps: true }
);

eventRegistrationSchema.index({ eventId: 1, memberId: 1 }, { unique: true });
eventRegistrationSchema.index({ clubId: 1, eventId: 1 });

export default mongoose.model("EventRegistration", eventRegistrationSchema);
