import { Router } from "express";
import mongoose from "mongoose";
import Equipment from "../../models/Equipment.js";
import EquipmentAllocation from "../../models/EquipmentAllocation.js";
import ClubMembership from "../../models/ClubMembership.js";
import { requireAuth, requireClubRole } from "../../middleware/auth.js";

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/stats", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const [items, allocations] = await Promise.all([
      Equipment.find({ clubId: req.params.clubId }).sort({ name: 1 }),
      EquipmentAllocation.aggregate([
        { $match: { clubId: new mongoose.Types.ObjectId(req.params.clubId), status: "allocated" } },
        { $group: { _id: null, quantity: { $sum: "$quantity" }, count: { $sum: 1 } } },
      ]),
    ]);
    const totalQuantity = items.reduce((total, item) => total + item.totalQuantity, 0);
    const availableQuantity = items.reduce((total, item) => total + item.availableQuantity, 0);
    res.json({
      data: {
        itemCount: items.length,
        totalQuantity,
        availableQuantity,
        allocatedQuantity: allocations[0]?.quantity ?? 0,
        activeAllocations: allocations[0]?.count || 0,
        lowStockItems: items.filter((item) => item.availableQuantity <= 2),
        byCategory: Object.values(items.reduce((groups, item) => {
          const category = item.category || "General";
          groups[category] ||= { category, itemCount: 0, totalQuantity: 0, availableQuantity: 0 };
          groups[category].itemCount += 1;
          groups[category].totalQuantity += item.totalQuantity;
          groups[category].availableQuantity += item.availableQuantity;
          return groups;
        }, {})),
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/", requireClubRole("Club Admin", "Coach", "Equipment Manager", "Member"), async (req, res, next) => {
  try {
    const items = await Equipment.find({ clubId: req.params.clubId }).sort({ name: 1 });
    res.json({ data: items });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireClubRole("Club Admin", "Equipment Manager"), async (req, res, next) => {
  try {
    const { name, category = "General", totalQuantity } = req.body;
    const quantity = Number(totalQuantity);
    if (!name || !Number.isInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "Name and non-negative integer totalQuantity are required" });
    }
    const item = await Equipment.create({
      clubId: req.params.clubId,
      name,
      category,
      totalQuantity: quantity,
      availableQuantity: quantity,
    });
    res.status(201).json({ data: item });
  } catch (error) {
    next(error);
  }
});

router.post("/:equipmentId/allocations", requireClubRole("Club Admin", "Equipment Manager"), async (req, res, next) => {
  try {
    const { userId } = req.body;
    const quantity = Number(req.body.quantity);
    if (!userId || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: "userId and positive integer quantity are required" });
    }
    const membership = await ClubMembership.findOne({
      clubId: req.params.clubId,
      userId,
      status: "active",
    });
    if (!membership) return res.status(404).json({ message: "Club member not found" });
    const item = await Equipment.findOneAndUpdate(
      { _id: req.params.equipmentId, clubId: req.params.clubId, availableQuantity: { $gte: quantity } },
      { $inc: { availableQuantity: -quantity } },
      { returnDocument: "after" }
    );
    if (!item) return res.status(400).json({ message: "Insufficient stock or item not found" });
    try {
      const allocation = await EquipmentAllocation.create({
        clubId: req.params.clubId,
        equipmentId: item._id,
        userId,
        quantity,
      });
      res.status(201).json({ data: allocation });
    } catch (error) {
      await Equipment.updateOne(
        { _id: item._id, clubId: req.params.clubId },
        { $inc: { availableQuantity: quantity } }
      );
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.patch("/allocations/:allocationId/return", requireClubRole("Club Admin", "Equipment Manager"), async (req, res, next) => {
  try {
    const allocation = await EquipmentAllocation.findOneAndUpdate(
      { _id: req.params.allocationId, clubId: req.params.clubId, status: "allocated" },
      { $set: { status: "returned", returnedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!allocation) return res.status(404).json({ message: "Active allocation not found" });
    await Equipment.updateOne(
      { _id: allocation.equipmentId, clubId: req.params.clubId },
      { $inc: { availableQuantity: allocation.quantity } }
    );
    res.json({ data: allocation });
  } catch (error) {
    next(error);
  }
});

export default router;
