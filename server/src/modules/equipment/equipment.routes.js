import { Router } from "express";
import Equipment from "../../models/Equipment.js";
import EquipmentAllocation from "../../models/EquipmentAllocation.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const filter = { clubId: req.params.clubId };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) filter.name = { $regex: req.query.search, $options: "i" };
    const equipment = await Equipment.find(filter).sort({ name: 1 });
    res.json({ data: equipment });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Equipment Manager"), async (req, res, next) => {
  try {
    const { name, category = "General", description = "", totalQuantity, availableQuantity } = req.body;
    if (!name || totalQuantity === undefined) {
      return res.status(400).json({ message: "Name and totalQuantity are required" });
    }
    const quantity = Number(totalQuantity);
    if (!Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "totalQuantity must be a non-negative integer" });
    }
    const available = availableQuantity === undefined ? quantity : Number(availableQuantity);
    if (!Number.isInteger(available) || available < 0 || available > quantity) {
      return res.status(400).json({ message: "availableQuantity must be between 0 and totalQuantity" });
    }
    const item = await Equipment.create({
      clubId: req.params.clubId,
      name,
      category,
      description,
      totalQuantity: quantity,
      availableQuantity: available,
    });
    res.status(201).json({ data: item });
  } catch (error) {
    next(error);
  }
});

router.patch("/:equipmentId", requireClubRole("Club Admin", "Equipment Manager"), async (req, res, next) => {
  try {
    const allowed = ["name", "category", "description", "totalQuantity", "availableQuantity", "condition"];
    const update = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    }
    const item = await Equipment.findOne({ _id: req.params.equipmentId, clubId: req.params.clubId });
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    item.set(update);
    await item.save();
    res.json({ data: item });
  } catch (error) {
    next(error);
  }
});

router.delete("/:equipmentId", requireClubRole("Club Admin", "Equipment Manager"), async (req, res, next) => {
  try {
    const item = await Equipment.findOneAndDelete({ _id: req.params.equipmentId, clubId: req.params.clubId });
    if (!item) return res.status(404).json({ message: "Equipment not found" });
    await EquipmentAllocation.deleteMany({ equipmentId: item._id, clubId: req.params.clubId });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

router.get("/:equipmentId/allocations", requireClubRole("Club Admin", "Coach", "Equipment Manager"), async (req, res, next) => {
  try {
    const allocations = await EquipmentAllocation.find({
      clubId: req.params.clubId,
      equipmentId: req.params.equipmentId,
    }).populate("userId", "name email").sort({ createdAt: -1 });
    res.json({ data: allocations });
  } catch (error) {
    next(error);
  }
});

async function allocate(req, res, next) {
  try {
    const equipmentId = req.params.equipmentId || req.body.equipmentId;
    const quantity = Number(req.body.quantity);
    const userId = req.body.userId;
    if (!equipmentId || !userId || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: "equipmentId, userId and a positive quantity are required" });
    }
    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId,
      status: "active",
    });
    if (!membership) return res.status(404).json({ message: "Club member not found" });

    const updated = await Equipment.findOneAndUpdate(
      { _id: equipmentId, clubId: req.params.clubId, availableQuantity: { $gte: quantity } },
      { $inc: { availableQuantity: -quantity } },
      { returnDocument: "after" }
    );
    if (!updated) {
      return res.status(400).json({ message: "Insufficient stock or item not found" });
    }
    try {
      const allocation = await EquipmentAllocation.create({
        clubId: req.params.clubId,
        equipmentId: updated._id,
        userId,
        quantity,
        status: "allocated",
        notes: req.body.notes || "",
      });
      res.status(201).json({ data: { allocation, availableQuantity: updated.availableQuantity } });
    } catch (error) {
      await Equipment.updateOne(
        { _id: updated._id, clubId: req.params.clubId },
        { $inc: { availableQuantity: quantity } }
      );
      next(error);
    }
  } catch (error) {
    next(error);
  }
}

router.post("/allocate", requireClubRole("Club Admin", "Equipment Manager"), allocate);
router.post("/:equipmentId/allocations", requireClubRole("Club Admin", "Equipment Manager"), allocate);

async function returnAllocation(req, res, next) {
  try {
    const filter = {
      _id: req.params.allocationId,
      clubId: req.params.clubId,
      status: "allocated",
    };
    if (req.params.equipmentId) filter.equipmentId = req.params.equipmentId;
    const allocation = await EquipmentAllocation.findOne(filter);
    if (!allocation) return res.status(404).json({ message: "Active allocation not found" });
    const status = req.body.status || "returned";
    if (!["returned", "damaged", "lost"].includes(status)) {
      return res.status(400).json({ message: "Status must be returned, damaged or lost" });
    }
    allocation.status = status;
    allocation.returnedAt = new Date();
    allocation.notes = req.body.notes || allocation.notes;
    await allocation.save();
    if (status === "returned") {
      await Equipment.updateOne(
        { _id: allocation.equipmentId, clubId: req.params.clubId },
        { $inc: { availableQuantity: allocation.quantity } }
      );
    }
    res.json({ data: allocation });
  } catch (error) {
    next(error);
  }
}

router.patch("/allocations/:allocationId/return", requireClubRole("Club Admin", "Equipment Manager"), returnAllocation);
router.patch("/:equipmentId/return/:allocationId", requireClubRole("Club Admin", "Equipment Manager"), returnAllocation);

export default router;
