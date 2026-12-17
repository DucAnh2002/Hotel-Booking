const mongoose = require("mongoose");

const amenityBookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    guestName: {
      type: String,
      required: true,
      trim: true,
    },
    roomNumber: {
      type: String,
      required: true,
      trim: true,
    },
    amenityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Amenity",
      required: true,
      index: true,
    },
    // Snapshot để không thay đổi lịch sử khi dịch vụ đổi tên hoặc giá.
    serviceName: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
      index: true,
    },
    createdBy: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

amenityBookingSchema.index({
  amenityId: 1,
  date: 1,
  startTime: 1,
  endTime: 1,
  status: 1,
});

module.exports = mongoose.model("AmenityBooking", amenityBookingSchema);
