import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    type: {
      type: String,
      enum: ["membership", "announcement", "training", "equipment", "event", "system"],
      default: "system",
    },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ clubId: 1, userId: 1, isRead: 1, createdAt: -1 });
export default mongoose.model("Notification", notificationSchema);
