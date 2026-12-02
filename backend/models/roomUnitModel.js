const mongoose = require("mongoose");

const roomUnitSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
      index: true,
    },

    roomNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    floor: {
      type: Number,
      default: 1,
    },

    status: {
      type: String,
      enum: ["available", "cleaning", "maintenance"],
      default: "available",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
    allocationVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

// Không cho phép trùng số phòng
roomUnitSchema.index({ roomNumber: 1 }, { unique: true });

module.exports = mongoose.model("RoomUnit", roomUnitSchema);
