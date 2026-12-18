import mongoose from "mongoose";

const equipmentAllocationSchema = new mongoose.Schema(
  {
    clubId: { type: mongoose.Schema.Types.ObjectId, ref: "Club", required: true },
    equipmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Equipment", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    quantity: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["allocated", "returned", "damaged", "lost"],
      default: "allocated",
    },
    allocatedAt: { type: Date, default: Date.now },
    returnedAt: { type: Date, default: null },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

equipmentAllocationSchema.index({ clubId: 1, equipmentId: 1, status: 1 });

export default mongoose.model("EquipmentAllocation", equipmentAllocationSchema);
