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

    const bookingDateFilter = {
      checkedInAt: { $gte: startDate, $lt: endDate },
      bookingStatus: "checked_in",
    };

    const orderDateFilter = {
      createdAt: { $gte: startDate, $lt: endDate },
    };

    const [
      bookingCount,
      foodOrderCount,
      bookingRevenueResult,
      orderRevenueResult,
      recentBookings,
      recentFoodOrders,
      roomUnits,
      occupiedRoomUnits,
      bookingRevenueByDay,
      orderRevenueByDay,
    ] = await Promise.all([
      // Số booking được tạo trong kỳ
      Booking.countDocuments({
        createdAt: { $gte: startDate, $lt: endDate },
      }),

      // Số Order được tạo thành công trong kỳ
      Order.countDocuments(orderDateFilter),

      // Doanh thu Booking: tính tại thời điểm Check-in
      Booking.aggregate([
        { $match: bookingDateFilter },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalPrice" },
          },
        },
      ]),

      // Doanh thu Order: tính tại thời điểm tạo Order
      Order.aggregate([
        { $match: orderDateFilter },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalPrice" },
          },
        },
      ]),

      // Booking gần đây
      Booking.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "guestName guestEmail roomId roomUnitId totalPrice paymentStatus bookingStatus checkedInAt createdAt",
        )
        .populate("roomId", "roomType")
        .populate("roomUnitId", "roomNumber")
        .lean(),

      // Order gần đây
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "orderCode customerName roomNumber totalPrice status source createdAt",
        )
        .lean(),

      // Danh sách phòng vật lý
      RoomUnit.find({ isActive: true }).select("roomNumber status").lean(),

      // Phòng đang có khách Check-in
      Booking.find({
        bookingStatus: "checked_in",
        roomUnitId: { $ne: null },
      }).distinct("roomUnitId"),

      // Doanh thu Booking theo ngày Check-in
      Booking.aggregate([
        { $match: bookingDateFilter },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$checkedInAt",
                timezone: TIME_ZONE,
              },
            },
            revenue: { $sum: "$totalPrice" },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Doanh thu Order theo ngày tạo
      Order.aggregate([
        { $match: orderDateFilter },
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
      ]),
    ]);

    // 1. Tổng hợp doanh thu
    const bookingRevenue = bookingRevenueResult[0]?.total || 0;
    const orderRevenue = orderRevenueResult[0]?.total || 0;
    const totalRevenue = bookingRevenue + orderRevenue;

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

    // 3. Gộp doanh thu Booking và Order theo ngày
    const bookingRevenueMap = new Map(
      bookingRevenueByDay.map((item) => [item._id, item.revenue]),
    );

    const orderRevenueMap = new Map(
      orderRevenueByDay.map((item) => [item._id, item.revenue]),
    );

    const revenueChart = buildDateRange(startDate, endDate).map((date) => {
      const booking = bookingRevenueMap.get(date) || 0;
      const order = orderRevenueMap.get(date) || 0;

      return {
        date,
        bookingRevenue: booking,
        orderRevenue: order,
        revenue: booking + order,
      };
    });

    // 4. Trả dữ liệu Dashboard
    return res.status(200).json({
      success: true,
      data: {
        period,

        summary: {
          revenue: totalRevenue,
          bookingRevenue,
          orderRevenue,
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
        revenueRules: {
          booking: "checkedInAt",
          order: "createdAt",
        },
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
