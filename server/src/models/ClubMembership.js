import mongoose from "mongoose";

const clubMembershipSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    role: {
      type: String,
      enum: ["Club Admin", "Coach", "Equipment Manager", "Member"],
      default: "Member",
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
<<<<<<< HEAD
    joinedAt: { type: Date, default: Date.now },
=======
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
  },
  { timestamps: true }
);

clubMembershipSchema.index({ userId: 1, clubId: 1 }, { unique: true });
<<<<<<< HEAD
=======

>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
export default mongoose.model("ClubMembership", clubMembershipSchema);
