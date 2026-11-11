const express = require("express");
const router = express.Router();

const {
  getAllRoomUnits,
  getRoomUnitById,
  createRoomUnit,
  updateRoomUnit,
  updateRoomUnitStatus,
  deleteRoomUnit,
} = require("../controllers/roomUnitController");

// GET /api/v1/room-units
router.get("/", getAllRoomUnits);

// GET /api/v1/room-units/:id
router.get("/:id", getRoomUnitById);

// POST /api/v1/room-units
router.post("/", createRoomUnit);

// PUT /api/v1/room-units/:id
router.put("/:id", updateRoomUnit);

// PATCH /api/v1/room-units/:id/status
router.patch("/:id/status", updateRoomUnitStatus);

// DELETE /api/v1/room-units/:id
router.delete("/:id", deleteRoomUnit);

module.exports = router;
