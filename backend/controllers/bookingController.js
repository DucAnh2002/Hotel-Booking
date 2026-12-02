const mongoose = require("mongoose");
const Booking = require("../models/bookingModel");
const Order = require("../models/foodModel");
const Room = require("../models/roomModel");
const sendEmail = require("../utils/sendEmail");
const bookingEmailTemplate = require("../utils/emailTemplate");
const allocateRoomUnit = require("../utils/roomUnitAllocation");
const axios = require("axios");

const RoomUnit = require("../models/roomUnitModel");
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
    const {
      guestName,
      guestEmail,
      guestPhone,
      roomId,
      checkInDate,
      checkOutDate,
      guests,
      paymentMethod,
    } = req.body;

    if (
      !roomId ||
      !checkInDate ||
      !checkOutDate ||
      !guestEmail ||
      !guestName ||
      !guestPhone
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng cung cấp các thông tin cần thiết: roomId, checkInDate, checkOutDate, guestEmail ,guestName , guestPhone ",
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
          guestName,
          guestEmail,
          guestPhone: guestPhone || "",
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

// CHECK-IN
const checkInBooking = async (req, res) => {
  const { bookingId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    return res.status(400).json({
      success: false,
      message: "Booking ID không hợp lệ",
    });
  }

  const session = await mongoose.startSession();

  try {
    let updatedBooking;

    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);

      if (!booking) {
        const error = new Error("Không tìm thấy booking");
        error.statusCode = 404;
        throw error;
      }

      if (booking.bookingStatus !== "confirmed") {
        const error = new Error("Chỉ booking đã xác nhận mới được check-in");
        error.statusCode = 400;
        throw error;
      }

      if (!booking.roomUnitId) {
        const error = new Error("Booking chưa được phân bổ phòng vật lý");
        error.statusCode = 400;
        throw error;
      }

      const roomUnit = await RoomUnit.findOne({
        _id: booking.roomUnitId,
        isActive: true,
      }).session(session);

      if (!roomUnit) {
        const error = new Error(
          "Không tìm thấy phòng hoặc phòng đã ngừng hoạt động",
        );
        error.statusCode = 404;
        throw error;
      }

      if (roomUnit.status !== "available") {
        const error = new Error(
          `Không thể check-in: phòng hiện đang ${roomUnit.status}`,
        );
        error.statusCode = 409;
        throw error;
      }

      // Cập nhật có điều kiện để tránh hai nhân viên
      // cùng check-in một booking đồng thời.
      const result = await Booking.updateOne(
        {
          _id: bookingId,
          bookingStatus: "confirmed",
        },
        {
          $set: { bookingStatus: "checked_in" },
        },
        { session },
      );

      if (result.modifiedCount !== 1) {
        const error = new Error("Booking đã được xử lý bởi một nhân viên khác");
        error.statusCode = 409;
        throw error;
      }

      updatedBooking = booking;
    });

    updatedBooking = await Booking.findById(bookingId)
      .populate("roomId")
      .populate("roomUnitId");

    return res.status(200).json({
      success: true,
      message: "Check-in thành công",
      data: updatedBooking,
    });
  } catch (error) {
    console.error("Check-in error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Không thể thực hiện check-in",
    });
  } finally {
    await session.endSession();
  }
};

// CHECK-OUT
const checkOutBooking = async (req, res) => {
  const { bookingId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    return res.status(400).json({
      success: false,
      message: "Booking ID không hợp lệ",
    });
  }

  const session = await mongoose.startSession();

  try {
    let updatedBooking;

    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);

      if (!booking) {
        const error = new Error("Không tìm thấy booking");
        error.statusCode = 404;
        throw error;
      }

      if (booking.bookingStatus !== "checked_in") {
        const error = new Error("Chỉ booking đã check-in mới được check-out");
        error.statusCode = 400;
        throw error;
      }

      if (!booking.roomUnitId) {
        const error = new Error("Booking không có thông tin phòng vật lý");
        error.statusCode = 400;
        throw error;
      }

      const roomUnit = await RoomUnit.findOne({
        _id: booking.roomUnitId,
        isActive: true,
      }).session(session);

      if (!roomUnit) {
        const error = new Error(
          "Không tìm thấy phòng hoặc phòng đã ngừng hoạt động",
        );
        error.statusCode = 404;
        throw error;
      }

      const bookingResult = await Booking.updateOne(
        {
          _id: bookingId,
          bookingStatus: "checked_in",
        },
        {
          $set: { bookingStatus: "checked_out" },
        },
        { session },
      );

      if (bookingResult.modifiedCount !== 1) {
        const error = new Error("Booking đã được xử lý bởi một nhân viên khác");
        error.statusCode = 409;
        throw error;
      }

      const roomResult = await RoomUnit.updateOne(
        {
          _id: roomUnit._id,
          status: roomUnit.status,
        },
        {
          $set: { status: "cleaning" },
        },
        { session },
      );

      if (roomResult.modifiedCount !== 1) {
        const error = new Error("Không thể cập nhật trạng thái phòng");
        error.statusCode = 409;
        throw error;
      }
    });

    updatedBooking = await Booking.findById(bookingId)
      .populate("roomId")
      .populate("roomUnitId");

    return res.status(200).json({
      success: true,
      message: "Check-out thành công. Phòng đang chờ dọn dẹp.",
      data: updatedBooking,
    });
  } catch (error) {
    console.error("Check-out error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Không thể thực hiện check-out",
    });
  } finally {
    await session.endSession();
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
  checkInBooking,
  checkOutBooking,
  getMyBookings,
  removeFromBookings,
  listAllBookings,
  ListAllOrders,
};
