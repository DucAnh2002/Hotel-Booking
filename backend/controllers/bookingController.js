const mongoose = require("mongoose");
const Booking = require("../models/bookingModel");
const Order = require("../models/foodModel");
const Room = require("../models/roomModel");
const sendEmail = require("../utils/sendEmail");
const bookingEmailTemplate = require("../utils/emailTemplate");
const allocateRoomUnit = require("../utils/roomUnitAllocation");
const axios = require("axios");

// Helper tạo lỗi có HTTP status
const createHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Lấy email user từ Auth0
const getUserEmail = async (token) => {
  try {
    const response = await axios.get(
      "https://dev-nw1rm8udcnlm6ta2.us.auth0.com/userinfo",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data.email;
  } catch (error) {
    console.error("❌ Lỗi khi lấy email user:", error);
    throw new Error("Không thể lấy email user");
  }
};

// BOOK ROOM
const bookRoom = async (req, res) => {
  console.log("HEADERS:", req.headers);
  console.log("USER CHECK", req.auth);
  let session;

  try {
    const userId = req.auth.sub;

    // 1. Kiểm tra access token
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const token = authHeader.split(" ")[1];
    const userEmail = await getUserEmail(token);
    console.log("USER EMAIL:", userEmail);

    // 2. Lấy dữ liệu từ Customer Frontend
    const { roomId, checkInDate, checkOutDate, guests, paymentMethod } =
      req.body;

    if (!roomId || !checkInDate || !checkOutDate) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp roomId, checkInDate và checkOutDate",
      });
    }

    if (!mongoose.isValidObjectId(roomId)) {
      return res.status(400).json({
        success: false,
        message: "roomId không hợp lệ",
      });
    }

    // 3. Validate ngày
    const inDate = new Date(checkInDate);
    const outDate = new Date(checkOutDate);

    if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Ngày không hợp lệ",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    inDate.setHours(0, 0, 0, 0);
    outDate.setHours(0, 0, 0, 0);

    if (inDate < today) {
      return res.status(400).json({
        success: false,
        message: "Ngày nhận phòng phải từ hôm nay trở đi",
      });
    }

    if (inDate >= outDate) {
      return res.status(400).json({
        success: false,
        message: "Ngày trả phòng phải sau ngày nhận phòng",
      });
    }

    // 4. Khởi tạo các biến nhận kết quả transaction
    let booking;
    let room;
    let allocatedRoomUnit;

    // 5. Transaction: kiểm tra và phân bổ phòng + tạo booking
    session = await mongoose.startSession();

    await session.withTransaction(
      async () => {
        // Kiểm tra loại phòng
        room = await Room.findById(roomId).session(session);

        if (!room) {
          throw createHttpError("Không tìm thấy loại phòng", 404);
        }

        // Giữ lại kiểm tra booking trùng chính xác của cùng user
        console.log("USER ID:", userId);
        const existingBooking = await Booking.findOne({
          userId,
          roomId,
          checkInDate: inDate,
          checkOutDate: outDate,
        }).session(session);

        if (existingBooking) {
          throw createHttpError(
            "Bạn đã đặt phòng này trong khoảng thời gian này rồi!",
            400,
          );
        }

        // Tự động tìm và phân bổ một phòng vật lý còn trống
        allocatedRoomUnit = await allocateRoomUnit({
          roomId,
          checkInDate: inDate,
          checkOutDate: outDate,
          session,
        });

        if (!allocatedRoomUnit) {
          throw createHttpError(
            "Rất tiếc, loại phòng này hiện không còn phòng trống trong khoảng thời gian bạn chọn.",
            409,
          );
        }

        // Tính tổng tiền
        const nights =
          (outDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24);

        const totalPrice = nights * room.price;

        // Tạo booking có cả roomId và roomUnitId
        booking = new Booking({
          userId,
          roomId,
          roomUnitId: allocatedRoomUnit._id,
          checkInDate: inDate,
          checkOutDate: outDate,
          guests,
          totalPrice,
          paymentMethod,
          bookingStatus: "confirmed",
        });

        await booking.save({ session });
      },
      {
        readPreference: "primary",
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      },
    );

    console.log("✅ Booking saved:", booking._id);
    console.log("✅ Allocated RoomUnit:", allocatedRoomUnit.roomNumber);

    // 6. Gửi email SAU KHI transaction đã commit thành công
    // Không gửi email bên trong transaction vì transaction có thể retry.
    try {
      const imageUrl = `${process.env.SERVER_URL}/upload/rooms/${room.image}`;

      const html = bookingEmailTemplate({
        bookingId: booking._id.toString(),
        roomName: room.roomType,
        roomImage: imageUrl,
        checkInDate,
        checkOutDate,
        guests,
        totalPrice: booking.totalPrice,
        paymentMethod,
      });

      await sendEmail(userEmail, "Your booking is confirmed", html);

      console.log("✅ Booking email sent to:", userEmail);
    } catch (emailError) {
      console.error("❌ Booking saved but email failed:", emailError.message);
    }

    // 7. Trả về kết quả thành công
    return res.status(200).json({
      success: true,
      message: "✅ Đặt phòng thành công!",
    });
  } catch (err) {
    console.error("❌ Lỗi khi đặt phòng:", err);

    const statusCode = err.statusCode || 500;

    return res.status(statusCode).json({
      success: false,
      message: err.message || "Lỗi khi đặt phòng",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// REMOVE BOOKING
const removeFromBookings = async (req, res) => {
  try {
    const userId = req.auth.sub;
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({
        message: "Bạn chưa đặt phòng nào!",
      });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        message: "Không tìm thấy booking!",
      });
    }

    await Booking.findByIdAndDelete(bookingId);

    res.status(200).json({
      success: true,
      message: "Đã hủy đặt phòng!",
    });
  } catch (error) {
    console.error("❌ Lỗi khi hủy booking:", error);

    res.status(500).json({
      success: false,
      message: "Lỗi khi hủy booking",
    });
  }
};

// Lấy danh sách phòng đã đặt của user
const getMyBookings = async (req, res) => {
  try {
    const userId = req.auth.sub;

    const bookings = await Booking.find({ userId })
      .populate("roomId")
      .populate("roomUnitId");

    res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (err) {
    console.error("❌ Lỗi khi lấy danh sách phòng đã đặt:", err);

    res.status(500).json({
      success: false,
      message: "Lỗi khi lấy danh sách phòng đã đặt",
    });
  }
};

// Admin: lấy tất cả booking
const listAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("roomId")
      .populate("roomUnitId");

    res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    console.error("❌ Lỗi khi lấy danh sách booking:", error);

    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách booking",
    });
  }
};

// Admin: lấy tất cả order đồ ăn
const ListAllOrders = async (req, res) => {
  try {
    const orders = await Order.find();

    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error("❌ Lỗi khi lấy danh sách order:", error);

    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy danh sách tất cả order",
    });
  }
};

module.exports = {
  bookRoom,
  getMyBookings,
  removeFromBookings,
  listAllBookings,
  ListAllOrders,
};
