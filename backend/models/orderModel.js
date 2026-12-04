const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    foodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Food",
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    image: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    // Khách tự đặt: có userId.
    // Nhân viên tạo thay khách: không bắt buộc userId.
    userId: {
      type: String,
      default: null,
    },

    orderCode: {
      type: String,
      unique: true,
      sparse: true,
    },

    customerName: {
      type: String,
      default: "",
    },

    roomNumber: {
      type: String,
      default: "",
    },

    createdBy: {
      type: String,
      default: null,
    },

    source: {
      type: String,
      enum: ["customer", "staff"],
      default: "customer",
    },

    // Dữ liệu đơn nhiều món do nhân viên tạo
    items: {
      type: [orderItemSchema],
      default: [],
    },

    totalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Các field cũ để tương thích đơn khách hàng
    name: {
      type: String,
      default: "",
    },

    price: {
      type: Number,
      default: 0,
      min: 0,
    },

    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },

    image: {
      type: String,
      default: "",
    },

    deliveryDate: {
      type: Date,
      required: true,
    },

    deliveryTime: {
      type: String,
      required: true,
    },

    note: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "cooking", "delivering", "completed", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Order", orderSchema);
