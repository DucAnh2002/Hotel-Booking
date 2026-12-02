const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    roomType: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: "room",
      enum: ["room"],
    },
    image: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      defaut: true,
    },
  },
  { timestamps: true },
);

// Không cho phép trùng tên loại phòng, không phân biệt hoa /thường.
roomSchema.index(
  { roomType: 1 },
  {
    unique: true,
    collation: {
      locate: "en",
      strength: 2,
    },
  },
);

module.exports = mongoose.model("Room", roomSchema);
