import mongoose from "mongoose";

const equipmentSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, default: "General", trim: true, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    totalQuantity: { type: Number, required: true, min: 0 },
    availableQuantity: { type: Number, required: true, min: 0 },
    condition: {
      type: String,
      enum: ["good", "fair", "damaged", "maintenance"],
      default: "good",
    },
  },
  { timestamps: true }
);

equipmentSchema.index({ clubId: 1, name: 1 });

export default mongoose.model("Equipment", equipmentSchema);
