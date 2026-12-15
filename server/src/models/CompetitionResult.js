import mongoose from "mongoose";

const competitionResultSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    participantName: { type: String, required: true, trim: true, maxlength: 120 },
    rank: { type: Number, required: true, min: 1 },
    score: { type: String, default: "", trim: true, maxlength: 100 },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

competitionResultSchema.index({ eventId: 1, rank: 1 });

export default mongoose.model("CompetitionResult", competitionResultSchema);
