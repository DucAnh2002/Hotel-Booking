const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const checkJwt = require("../middlewares/checkJwt");
const loadUser = require("../middlewares/loadUser");
const { checkRole } = require("../middlewares/checkRole");

const {
  getAllRooms,
  addRoom,
  getRoomById,
} = require("../controllers/roomController");

// cấu hình upload ảnh
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "upload/rooms"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const upload = multer({ storage });

// routes
router.get("/list-room", getAllRooms);
router.get("/:id", getRoomById);

// dùng cho admin
router.post(
  "/add",
  checkJwt,
  loadUser,
  checkRole("admin", "manager"),
  upload.single("image"),
  addRoom,
);

module.exports = router;
