const crypto = require("crypto");
const Amenity = require("../models/amenityModel");
const AmenityBooking = require("../models/amenityBookingModel");

const ACTIVE_STATUSES = ["pending", "confirmed"];

const generateBookingCode = () =>
  `AMN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

// GET /api/v1/amenity-bookings
exports.getAllAmenityBookings = async (req, res, next) => {
  try {
    const { date, status, amenityId } = req.query;

    const filter = {};

    if (date) filter.date = date;
    if (status) filter.status = status;
    if (amenityId) filter.amenityId = amenityId;

    const bookings = await AmenityBooking.find(filter)
      .populate("amenityId", "name category")
      .sort({ date: 1, startTime: 1, createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/amenity-bookings
exports.createAmenityBooking = async (req, res, next) => {
  try {
    const { guestName, roomNumber, amenityId, date, startTime, endTime } =
      req.body;

    if (
      !guestName?.trim() ||
      !roomNumber?.trim() ||
      !amenityId ||
      !date ||
      !startTime ||
      !endTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin đặt tiện ích.",
      });
    }

    // Validate date format and actual calendar date.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: "Ngày đặt không hợp lệ.",
      });
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      return res.status(400).json({
        success: false,
        message: "Ngày đặt không tồn tại.",
      });
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      !timePattern.test(startTime) ||
      !timePattern.test(endTime) ||
      startTime >= endTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Khung giờ đặt không hợp lệ.",
      });
    }

    const amenity = await Amenity.findOne({
      _id: amenityId,
      isAvailable: true,
    });

    if (!amenity) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy dịch vụ hoặc dịch vụ đã ngừng hoạt động.",
      });
    }

    // Chỉ tính các lịch chưa hủy.
    const bookedCount = await AmenityBooking.countDocuments({
      amenityId,
      date,
      startTime,
      endTime,
      status: { $in: ACTIVE_STATUSES },
    });

    if (bookedCount >= amenity.capacityPerSlot) {
      return res.status(409).json({
        success: false,
        message: "Khung giờ này đã hết chỗ.",
      });
    }

    const booking = await AmenityBooking.create({
      bookingCode: generateBookingCode(),
      guestName: guestName.trim(),
      roomNumber: roomNumber.trim(),
      amenityId,
      serviceName: amenity.name,
      date,
      startTime,
      endTime,
      totalPrice: amenity.price,
      createdBy: req.user?.sub || null,
    });

    const populatedBooking = await AmenityBooking.findById(booking._id)
      .populate("amenityId", "name category")
      .lean();

    res.status(201).json({
      success: true,
      message: "Tạo lịch đặt tiện ích thành công.",
      data: populatedBooking,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/amenity-bookings/:bookingId/confirm
exports.confirmAmenityBooking = async (req, res, next) => {
  try {
    const booking = await AmenityBooking.findOneAndUpdate(
      {
        _id: req.params.bookingId,
        status: "pending",
      },
      { $set: { status: "confirmed" } },
      { new: true, runValidators: true },
    ).populate("amenityId", "name category");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lịch đặt đang chờ xác nhận.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Xác nhận lịch đặt thành công.",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/amenity-bookings/:bookingId/cancel
exports.cancelAmenityBooking = async (req, res, next) => {
  try {
    const booking = await AmenityBooking.findOneAndUpdate(
      {
        _id: req.params.bookingId,
        status: { $in: ["pending", "confirmed"] },
      },
      { $set: { status: "cancelled" } },
      { new: true, runValidators: true },
    ).populate("amenityId", "name category");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy lịch đặt có thể hủy.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Hủy lịch đặt thành công.",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/amenity-bookings/availability
exports.getAmenityAvailability = async (req, res, next) => {
  try {
    const { amenityId, date } = req.query;

    if (!amenityId || !date) {
      return res.status(400).json({
        success: false,
        message: "Thiếu amenityId hoặc date.",
      });
    }

    const amenity = await Amenity.findOne({
      _id: amenityId,
      isAvailable: true,
    }).lean();

    if (!amenity) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy dịch vụ.",
      });
    }

    const bookings = await AmenityBooking.find({
      amenityId,
      date,
      status: { $in: ACTIVE_STATUSES },
    }).lean();

    // Gom số lượt đặt theo từng khung giờ.
    const slotMap = {};

    for (const booking of bookings) {
      const key = `${booking.startTime}-${booking.endTime}`;
      slotMap[key] = (slotMap[key] || 0) + 1;
    }

    const slots = Object.entries(slotMap).map(([time, booked]) => ({
      time,
      booked,
      capacity: amenity.capacityPerSlot,
      remaining: Math.max(0, amenity.capacityPerSlot - booked),
      isFull: booked >= amenity.capacityPerSlot,
    }));

    res.status(200).json({
      success: true,
      data: {
        amenityId,
        date,
        capacity: amenity.capacityPerSlot,
        slots,
      },
    });
  } catch (error) {
    next(error);
  }
};
