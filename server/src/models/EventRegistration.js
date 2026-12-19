import mongoose from "mongoose";

const eventRegistrationSchema = new mongoose.Schema({
  clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["registered", "waitlisted", "cancelled"],
    default: "registered",
  },
  registeredAt: { type: Date, default: Date.now },
}, { timestamps: true });

eventRegistrationSchema.index({ eventId: 1, memberId: 1 }, { unique: true });

export default mongoose.model("EventRegistration", eventRegistrationSchema);
