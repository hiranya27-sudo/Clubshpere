import mongoose from "mongoose";

<<<<<<< HEAD
const clubSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sport: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

clubSchema.index({ name: 1, ownerId: 1 });
=======
const clubSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
}, { timestamps: true });

>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
export default mongoose.model("Club", clubSchema);
