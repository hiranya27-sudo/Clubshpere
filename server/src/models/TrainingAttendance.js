import mongoose from "mongoose";

const trainingAttendanceSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: "TrainingSession", required: true },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    attendanceStatus: {
      type: String,
      enum: ["present", "absent", "late", "excused"],
      default: "present",
    },
    method: { type: String, enum: ["manual", "QR"], default: "QR" },
    checkInTime: { type: Date, default: Date.now },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

trainingAttendanceSchema.index({ sessionId: 1, memberId: 1 }, { unique: true });
trainingAttendanceSchema.index({ clubId: 1, sessionId: 1 });

export default mongoose.model("TrainingAttendance", trainingAttendanceSchema);
