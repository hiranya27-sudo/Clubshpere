import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", default: null },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: "TrainingSession", default: null },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: {
      type: String,
      enum: ["present", "absent", "late", "excused"],
      default: "present",
    },
    attendanceStatus: {
      type: String,
      enum: ["present", "absent", "late", "excused"],
      default: null,
    },
    method: { type: String, enum: ["manual", "QR"], default: "manual" },
    checkInTime: { type: Date, default: null },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

attendanceSchema.index(
  { eventId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { eventId: { $type: "objectId" }, userId: { $type: "objectId" } } }
);
attendanceSchema.index(
  { sessionId: 1, memberId: 1 },
  { unique: true, partialFilterExpression: { sessionId: { $type: "objectId" }, memberId: { $type: "objectId" } } }
);
attendanceSchema.index({ clubId: 1, eventId: 1 });

export default mongoose.model("Attendance", attendanceSchema);
