import mongoose from "mongoose";

const memberProfileSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    phone: { type: String, trim: true, default: "" },
    position: { type: String, trim: true, default: "" },
    jerseyNumber: { type: Number, min: 0 },
    bio: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

memberProfileSchema.index({ userId: 1, clubId: 1 }, { unique: true });
export default mongoose.model("MemberProfile", memberProfileSchema);
