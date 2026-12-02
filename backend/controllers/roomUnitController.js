const mongoose = require("mongoose");
const Room = require("../models/roomModel");
const RoomUnit = require("../models/roomUnitModel");
const Booking = require("../models/bookingModel");

// GET /api/v1/room-units
const getAllRoomUnits = async (req, res) => {
  try {
    const { roomId, status, floor } = req.query;

    const filter = { isActive: true };

    if (roomId) {
      if (!mongoose.Types.ObjectId.isValid(roomId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid roomId",
        });
      }

      filter.roomId = roomId;
    }

    if (status) {
      const allowedStatuses = ["available", "cleaning", "maintenance"];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid room status",
        });
      }

      filter.status = status;
    }

    if (floor !== undefined) {
      const parsedFloor = Number(floor);

      if (!Number.isInteger(parsedFloor) || parsedFloor < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid floor",
        });
      }

      filter.floor = parsedFloor;
    }

    const roomUnits = await RoomUnit.find(filter)
      .populate("roomId", "roomType price rating image address")
      .sort({ floor: 1, roomNumber: 1 });

    return res.status(200).json({
      success: true,
      count: roomUnits.length,
      data: roomUnits,
    });
  } catch (error) {
    console.error("getAllRoomUnits error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get room units",
    });
  }
};

// GET /api/v1/room-units/:id
const getRoomUnitById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room unit ID",
      });
    }

    const roomUnit = await RoomUnit.findOne({
      _id: id,
      isActive: true,
    }).populate("roomId", "roomType price rating image address");

    if (!roomUnit) {
      return res.status(404).json({
        success: false,
        message: "Room unit not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: roomUnit,
    });
  } catch (error) {
    console.error("getRoomUnitById error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get room unit",
    });
  }
};

// POST /api/v1/room-units
const createRoomUnit = async (req, res) => {
  try {
    const { roomId, roomNumber, floor, status, notes } = req.body;

    if (!roomId || !roomNumber) {
      return res.status(400).json({
        success: false,
        message: "roomId and roomNumber are required",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roomId",
      });
    }

    const normalizedRoomNumber = String(roomNumber).trim().toUpperCase();

    if (!normalizedRoomNumber) {
      return res.status(400).json({
        success: false,
        message: "roomNumber cannot be empty",
      });
    }

    const room = await Room.findById(roomId);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room type not found",
      });
    }

    const allowedStatuses = ["available", "cleaning", "maintenance"];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room status",
      });
    }

    const parsedFloor = floor === undefined ? 1 : Number(floor);

    if (!Number.isInteger(parsedFloor) || parsedFloor < 1) {
      return res.status(400).json({
        success: false,
        message: "floor must be an integer greater than 0",
      });
    }

    const roomUnit = await RoomUnit.create({
      roomId,
      roomNumber: normalizedRoomNumber,
      floor: parsedFloor,
      status: status || "available",
      notes: notes || "",
    });

    const populatedRoomUnit = await RoomUnit.findById(roomUnit._id).populate(
      "roomId",
      "roomType price rating image address",
    );

    return res.status(201).json({
      success: true,
      message: "Room unit created successfully",
      data: populatedRoomUnit,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Room number already exists",
      });
    }

    console.error("createRoomUnit error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create room unit",
    });
  }
};

// PUT /api/v1/room-units/:id
const updateRoomUnit = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room unit ID",
      });
    }

    const roomUnit = await RoomUnit.findOne({
      _id: id,
      isActive: true,
    });

    if (!roomUnit) {
      return res.status(404).json({
        success: false,
        message: "Room unit not found",
      });
    }

    const { roomId, roomNumber, floor, notes } = req.body;

    if (roomId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(roomId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid roomId",
        });
      }

      const room = await Room.findById(roomId);

      if (!room) {
        return res.status(404).json({
          success: false,
          message: "Room type not found",
        });
      }

      roomUnit.roomId = roomId;
    }

    if (roomNumber !== undefined) {
      const normalizedRoomNumber = String(roomNumber).trim().toUpperCase();

      if (!normalizedRoomNumber) {
        return res.status(400).json({
          success: false,
          message: "roomNumber cannot be empty",
        });
      }

      roomUnit.roomNumber = normalizedRoomNumber;
    }

    if (floor !== undefined) {
      const parsedFloor = Number(floor);

      if (!Number.isInteger(parsedFloor) || parsedFloor < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid floor",
        });
      }

      roomUnit.floor = parsedFloor;
    }

    if (notes !== undefined) {
      roomUnit.notes = notes;
    }

    await roomUnit.save();

    const updatedRoomUnit = await RoomUnit.findById(id).populate(
      "roomId",
      "roomType price rating image address",
    );

    return res.status(200).json({
      success: true,
      message: "Room unit updated successfully",
      data: updatedRoomUnit,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Room number already exists",
      });
    }

    console.error("updateRoomUnit error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update room unit",
    });
  }
};

// PATCH /api/v1/room-units/:id/status
const updateRoomUnitStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room unit ID",
      });
    }

    const allowedStatuses = ["available", "cleaning", "maintenance"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room status",
      });
    }

    const roomUnit = await RoomUnit.findOne({
      _id: id,
      isActive: true,
    });

    if (!roomUnit) {
      return res.status(404).json({
        success: false,
        message: "Room unit not found",
      });
    }

    // Không cho chuyển trạng thái khi khách đang ở trong phòng
    const activeBooking = await Booking.findOne({
      roomUnitId: id,
      bookingStatus: "checked_in",
    });

    if (activeBooking && status !== roomUnit.status) {
      return res.status(409).json({
        success: false,
        message: "Cannot change status while a guest is checked in",
      });
    }

    roomUnit.status = status;
    await roomUnit.save();

    return res.status(200).json({
      success: true,
      message: "Room unit status updated successfully",
      data: roomUnit,
    });
  } catch (error) {
    console.error("updateRoomUnitStatus error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update room unit status",
    });
  }
};

// DELETE /api/v1/room-units/:id
// Soft delete: chỉ ngừng khai thác, không xóa document
const deleteRoomUnit = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room unit ID",
      });
    }

    const roomUnit = await RoomUnit.findOne({
      _id: id,
      isActive: true,
    });

    if (!roomUnit) {
      return res.status(404).json({
        success: false,
        message: "Room unit not found",
      });
    }

    const hasActiveBooking = await Booking.findOne({
      roomUnitId: id,
      bookingStatus: { $in: ["confirmed", "checked_in"] },
      checkOutDate: { $gt: new Date() },
    });

    if (hasActiveBooking) {
      return res.status(409).json({
        success: false,
        message: "Cannot deactivate a room unit with an active booking",
      });
    }

    roomUnit.isActive = false;
    await roomUnit.save();

    return res.status(200).json({
      success: true,
      message: "Room unit deactivated successfully",
    });
  } catch (error) {
    console.error("deleteRoomUnit error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate room unit",
    });
  }
};

module.exports = {
  getAllRoomUnits,
  getRoomUnitById,
  createRoomUnit,
  updateRoomUnit,
  updateRoomUnitStatus,
  deleteRoomUnit,
};
