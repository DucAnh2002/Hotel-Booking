const { default: mongoose } = require("mongoose");
const Room = require("../models/roomModel");

// Escape ký tự đặc biệt khi tìm tên loại phòng,
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// lấy danh sách tất cả phòng
const getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ isActive: { $ne: false } }).sort({
      createAt: -1,
    });

    return res.status(200).json({
      success: true,
      data: rooms,
    });
  } catch (err) {
    console.error("Lỗi khi lấy danh sách loại phòng", err);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách loại phòng",
    });
  }
};

// lấy chi tiết loại phòng.
const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "ID loại phòng không hợp lệ",
      });
    }

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy loại phòng",
      });
    }

    return res.status(200).json({
      success: true,
      data: room,
    });
  } catch (err) {
    console.error("❌ Lỗi khi lấy phòng:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// thêm loại phòng mới
const addRoom = async (req, res) => {
  try {
    const { roomType, rating, address, price, category } = req.body;
    // validate dữ liệu bắt buộc
    if (
      !roomType?.trim() ||
      !address?.trim() ||
      rating === undefined ||
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin loại phòng",
      });
    }
    // Schema yêu cầu image
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng tải ảnh mẫu loại phòng",
      });
    }

    const normalizedRoomType = roomType.trim();

    //Kiểm tra trùng tên, không phân biệt hoa/thường.
    const exisingRoom = await Room.findOne({
      roomType: {
        $regex: `^${escapeRegex(normalizedRoomType)}$`,
        $options: "i",
      },
    });

    if (exisingRoom) {
      return res.status(409).json({
        success: false,
        message: "Loại phòng đã tồn tại",
      });
    }

    const newRoom = await Room.create({
      roomType: normalizedRoomType,
      rating: Number(rating),
      address: address.trim(),
      price: Number(price),
      category: category || "room",
      image: `/upload/rooms/${req.file.filename}`,
    });

    return res.status(201).json({
      success: true,
      message: "Thêm loại phòng thành công",
      data: newRoom,
    });
  } catch (err) {
    // Trường hợp hai request tạo cùng loại phòng gần như đồng thời
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Loại phòng này đã tồn tại",
      });
    }

    console.error("Lỗi khi thêm loại phòng:", err);

    return res.status(500).json({
      success: false,
      message: "Lỗi khi thêm loại phòng",
    });
  }
};

module.exports = { getAllRooms, addRoom, getRoomById };
