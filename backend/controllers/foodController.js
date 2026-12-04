const mongoose = require("mongoose");

const Food = require("../models/foodModel");
const Order = require("../models/orderModel");

const { getIO } = require("../config/socket");

// addFood to database
const addFood = async (req, res) => {
  try {
    const { name, description, price } = req.body;

    if (!name?.trim() || price == null || Number(price) <= 0) {
      return res.status(400).json({
        success: false,
        message: " Vui lòng nhập tên món và giá hợp lệ",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng tải lên hình ảnh món ăn",
      });
    }

    const newFood = await Food.create({
      name: name.trim(),
      description: description?.trim() || "",
      price: Number(price),
      image: req.file.filename,
    });

    return res.status(201).json({
      success: strue,
      message: "Đã thêm món ăn thành công",
      data: newFood,
    });
  } catch (err) {
    console.error("❌ Food error:", err);

    return res.status(500).json({
      success: false,
      message: "Lỗi khi thêm món ăn",
    });
  }
};

// get foodList
const getFoods = async (req, res) => {
  try {
    const foods = await Food.find({});
    res.json({ success: true, data: foods });
  } catch (err) {
    console.error("❌ Food error:", err);
    res
      .status(500)
      .json({ success: false, message: "Lỗi khi lấy danh sách món ăn" });
  }
};

// Đặt món ăn (order food) và lưu vào cơ sở dữ liệu.
const orderFood = async (req, res) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được người dùng, vui lòng đăng nhập lại!",
      });
    }
    const { name, price, image, deliveryDate, deliveryTime, note, quantity } =
      req.body || {};

    // kiểm tra dữ liệu đầu vào.
    if (!name || !image || !deliveryDate || !deliveryTime || quantity == null) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ thông tin đặt món" });
    }
    const date = new Date(deliveryDate);

    if (Number.isNaN(date.getTime())) {
      return res
        .status(400)
        .json({ success: false, message: "Ngày giao không hợp lệ" });
    }
    const newOrder = await Order.create({
      userId,
      source: "customer",
      orderCode: `ORD-${Date.now()}`,
      roomNumber: req.body.roomNumber || "",
      name,
      price,
      quantity,
      image,
      totalPrice: Number(price) * Number(quantity),
      deliveryDate,
      deliveryTime,
      note,
    });

    // Bắn sự kiện "NEW_FOOD_ORDER" đến phòng BẾP
    const io = getIO();
    io.to("kitchen").emit("NEW_FOOD_ORDER", {
      message: "Có đơn hàng F&B mới!",
      order: newOrder, // gửi thông tin đơn hàng mới
    });

    return res.status(201).json({
      success: true,
      message: " Đặt món ăn thành công!",
      data: newOrder,
    });
  } catch (err) {
    console.error("❌ Order food error:", err);
    res.status(500).json({
      success: false,
      message: " Lỗi khi đặt món ăn, vui lòng thử lại sau.",
    });
  }
};

// Lấy danh sách món ăn đã Order.
const getMyOrders = async (req, res) => {
  try {
    const userId = req.auth.sub;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được người dùng, vui lòng đăng nhập lại!",
      });
    }
    const orders = await Order.find({ userId, source: "customer" }).sort({
      createdAt: -1,
    });
    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    console.error("Lỗi khi lấy danh sách Order", error);
    res.status(500).json({
      success: false,
      message: "Lỗi khi lấy danh sách Order, vui lòng thử lại sau.",
    });
  }
};

// xóa đơn food trong danh sách order của user
const removeOrderItem = async (req, res) => {
  try {
    const userId = req.auth.sub;
    const { orderId } = req.params;
    console.log("🧪 Params:", req.params);
    console.log("🧪 orderId:", req.params.orderId);
    if (!orderId) {
      return res.status(400).json({ message: "Thiếu ID đơn hàng cần xóa." });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
    }

    if (order.userId !== userId) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xóa đơn hàng này." });
    }

    await Order.findByIdAndDelete(orderId);

    res
      .status(200)
      .json({ success: true, message: "✅ Đã xóa món ăn khỏi đơn hàng!" });
  } catch (err) {
    console.error("❌ Lỗi khi xóa món khỏi đơn hàng:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi xóa món ăn khỏi đơn hàng.",
    });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = [
      "pending",
      "cooking",
      "delivering",
      "completed",
      "rejected",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái đơn hàng không hợp lệ.",
      });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { status },
      { new: true, runValidators: true },
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng.",
      });
    }

    // Đồng bộ trạng thái đến các client đang kết nối
    const io = getIO();
    io.emit("FOOD_ORDER_UPDATED", order);

    return res.status(200).json({
      success: true,
      message: "Cập nhật trạng thái đơn hàng thành công.",
      data: order,
    });
  } catch (err) {
    console.error("Update order status error:", err);

    return res.status(500).json({
      success: false,
      message: "Lỗi khi cập nhật trạng thái đơn hàng.",
    });
  }
};

// Admin: lấy tất cả order đồ ăn
const ListAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .sort({ createdAt: -1 }) // Sắp xếp theo thời gian tạo mới nhất
      .lean();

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

const createStaffOrder = async (req, res) => {
  try {
    const staffId = req.auth?.sub;

    if (!staffId) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được nhân viên.",
      });
    }

    const {
      customerName,
      roomNumber,
      items,
      deliveryDate,
      deliveryTime,
      note,
    } = req.body;

    if (
      !customerName?.trim() ||
      !roomNumber?.trim() ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !deliveryDate ||
      !deliveryTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin đơn hàng.",
      });
    }

    const date = new Date(deliveryDate);

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Ngày giao không hợp lệ.",
      });
    }

    // Kiểm tra món và số lượng
    const quantities = new Map();

    for (const item of items) {
      if (
        !mongoose.Types.ObjectId.isValid(item.foodId) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Món ăn hoặc số lượng không hợp lệ.",
        });
      }

      const id = String(item.foodId);
      quantities.set(id, (quantities.get(id) || 0) + Number(item.quantity));
    }

    const foodIds = [...quantities.keys()];

    const foods = await Food.find({
      _id: { $in: foodIds },
    });

    if (foods.length !== foodIds.length) {
      return res.status(400).json({
        success: false,
        message: "Một hoặc nhiều món ăn không tồn tại.",
      });
    }

    // Snapshot thông tin món tại thời điểm đặt hàng
    const orderItems = foods.map((food) => ({
      foodId: food._id,
      name: food.name,
      price: Number(food.price),
      quantity: quantities.get(String(food._id)),
      image: food.image,
    }));

    const totalPrice = orderItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    );

    const order = await Order.create({
      orderCode: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: null,
      customerName: customerName.trim(),
      roomNumber: roomNumber.trim(),
      createdBy: staffId,
      source: "staff",
      items: orderItems,
      totalPrice,
      deliveryDate: date,
      deliveryTime,
      note: note || "",
      status: "pending",
    });

    const io = getIO();

    io.to("kitchen").emit("NEW_FOOD_ORDER", {
      message: "Có đơn hàng F&B mới từ nhân viên!",
      order,
    });

    return res.status(201).json({
      success: true,
      message: "Tạo đơn hàng thành công.",
      data: order,
    });
  } catch (error) {
    console.error("Create staff order error:", error);

    return res.status(500).json({
      success: false,
      message: "Lỗi khi tạo đơn hàng.",
    });
  }
};

module.exports = {
  addFood,
  getFoods,
  removeOrderItem,
  orderFood,
  getMyOrders,
  ListAllOrders,
  updateOrderStatus,
  createStaffOrder,
};
