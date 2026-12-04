const express = require("express");
const router = express.Router();

const multer = require("multer");
const checkJwt = require("../middlewares/checkJwt");
const loadUser = require("../middlewares/loadUser");
const { checkRole } = require("../middlewares/checkRole");
const path = require("path");
const {
  addFood,
  getFoods,
  removeOrderItem,
  orderFood,
  getMyOrders,
  ListAllOrders,
  updateOrderStatus,
  createStaffOrder,
} = require("../controllers/foodController");

// cấu hình multer để lưu trữ ảnh món ăn
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "upload/foods"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// cấu hình router thêm món
router.post(
  "/add",
  checkJwt,
  loadUser,
  checkRole("admin", "manager"),
  upload.single("image"),
  addFood,
);
// cấu hình router lấy danh sách món ăn
router.get("/list-food", getFoods);
router.delete("/remove/:orderId", checkJwt, removeOrderItem);

// Cấu hình router Order
router.post("/order", checkJwt, orderFood);
router.get("/my-orders", checkJwt, getMyOrders);
router.get(
  "/list-orders",
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "restaurant"),
  ListAllOrders,
);
router.patch(
  "/update-status/:orderId",
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "restaurant"),
  updateOrderStatus,
);

router.post(
  "/staff/create-order",
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "receptionist", "restaurant"),
  createStaffOrder,
);
module.exports = router;
