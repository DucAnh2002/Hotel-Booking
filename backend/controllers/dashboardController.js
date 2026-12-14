const Booking = require("../models/bookingModel");
const RoomUnit = require("../models/roomUnitModel");
const Order = require("../models/orderModel");

const TIME_ZONE = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const getVietnamDate = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
};

// Chuyển 00:00 giờ Việt Nam thành UTC Date
const vietnamMidnight = (year, month, day) =>
  new Date(Date.UTC(year, month - 1, day) - VN_OFFSET_MS);

const getPeriodRange = (period) => {
  const today = getVietnamDate();

  const todayStart = vietnamMidnight(today.year, today.month, today.day);

  let startDate;

  switch (period) {
    case "30d":
      startDate = new Date(todayStart);
      startDate.setUTCDate(startDate.getUTCDate() - 29);
      break;

    case "month":
      startDate = vietnamMidnight(today.year, today.month, 1);
      break;

    case "7d":
    default:
      startDate = new Date(todayStart);
      startDate.setUTCDate(startDate.getUTCDate() - 6);
  }

  const endDate = new Date(todayStart);
  endDate.setUTCDate(endDate.getUTCDate() + 1);

  return { startDate, endDate };
};

const getDateKey = (date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

const buildDateRange = (startDate, endDate) => {
  const result = [];
  const cursor = new Date(startDate);

  while (cursor < endDate) {
    result.push(getDateKey(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return result;
};

const getDashboardOverview = async (req, res) => {
  try {
    const allowedPeriods = ["7d", "30d", "month"];
    const period = allowedPeriods.includes(req.query.period)
      ? req.query.period
      : "7d";

    const { startDate, endDate } = getPeriodRange(period);

    // 1. Thống kê booking và doanh thu đã thanh toán
    const [
      bookingCount,
      revenueResult,
      recentBookings,
      foodOrderCount,
      recentFoodOrders,
      roomUnits,
      occupiedRoomUnits,
    ] = await Promise.all([
      Booking.countDocuments({
        createdAt: { $gte: startDate, $lt: endDate },
      }),

      Booking.aggregate([
        {
          $match: {
            paymentStatus: "paid",
            createdAt: { $gte: startDate, $lt: endDate },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalPrice" },
          },
        },
      ]),

      Booking.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "guestName guestEmail roomId roomUnitId totalPrice paymentStatus bookingStatus createdAt",
        )
        .populate("roomId", "roomType")
        .populate("roomUnitId", "roomNumber")
        .lean(),

      Order.countDocuments({
        createdAt: { $gte: startDate, $lt: endDate },
      }),

      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "orderCode customerName roomNumber totalPrice status source createdAt",
        )
        .lean(),

      RoomUnit.find({ isActive: true }).select("roomNumber status").lean(),

      Booking.find({
        bookingStatus: "checked_in",
        roomUnitId: { $ne: null },
      }).distinct("roomUnitId"),
    ]);

    // 2. Tình trạng phòng
    const occupiedIds = new Set(occupiedRoomUnits.map((id) => String(id)));

    const roomStatus = {
      occupied: 0,
      cleaning: 0,
      maintenance: 0,
      available: 0,
    };

    roomUnits.forEach((room) => {
      if (occupiedIds.has(String(room._id))) {
        roomStatus.occupied++;
        return;
      }

      if (roomStatus[room.status] !== undefined) {
        roomStatus[room.status]++;
      }
    });

    // 3. Doanh thu từng ngày
    const revenueByDay = await Booking.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          createdAt: { $gte: startDate, $lt: endDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: TIME_ZONE,
            },
          },
          revenue: { $sum: "$totalPrice" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const revenueMap = new Map(
      revenueByDay.map((item) => [item._id, item.revenue]),
    );

    const revenueChart = buildDateRange(startDate, endDate).map((date) => ({
      date,
      revenue: revenueMap.get(date) || 0,
    }));

    // 4. Trả dữ liệu Dashboard
    return res.status(200).json({
      success: true,
      data: {
        period,
        summary: {
          revenue: revenueResult[0]?.total || 0,
          bookingCount,
          foodOrderCount,
          amenityBookingCount: null,
        },
        roomStatus,
        revenueChart,
        recentBookings,
        recentFoodOrders,
        upcomingAmenities: [],
      },
      meta: {
        revenueDateField: "createdAt",
        revenueRule: "Chỉ tính booking có paymentStatus = paid",
        amenityBookingAvailable: false,
      },
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải dữ liệu Dashboard.",
    });
  }
};

module.exports = {
  getDashboardOverview,
};
