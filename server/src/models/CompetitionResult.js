import mongoose from "mongoose";

const participantResultSchema = new mongoose.Schema({
  participantId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  participantName: { type: String, required: true, trim: true },
  position: { type: Number, min: 1 },
  score: { type: String, trim: true, default: "" },
}, { _id: false });

const competitionResultSchema = new mongoose.Schema({
  clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  fixtureId: { type: mongoose.Schema.Types.ObjectId },
  title: { type: String, required: true, trim: true },
  status: { type: String, enum: ["draft", "final"], default: "draft" },
  participants: { type: [participantResultSchema], default: [] },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

export default mongoose.model("CompetitionResult", competitionResultSchema);
