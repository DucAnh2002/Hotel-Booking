const express = require("express");
const router = express.Router();

const checkJwt = require("../middlewares/checkJwt");
const loadUser = require("../middlewares/loadUser");
const { checkRole } = require("../middlewares/checkRole");

const {
  getAllAmenityBookings,
  createAmenityBooking,
  confirmAmenityBooking,
  cancelAmenityBooking,
  getAmenityAvailability,
} = require("../controllers/amenityBookingController");

const adminAmenityAccess = [
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "reception"),
];

router.get("/", adminAmenityAccess, getAllAmenityBookings);
router.post("/", adminAmenityAccess, createAmenityBooking);

// Đặt route cụ thể trước route có tham số.
router.get("/availability", adminAmenityAccess, getAmenityAvailability);

router.patch("/:bookingId/confirm", adminAmenityAccess, confirmAmenityBooking);

router.patch("/:bookingId/cancel", adminAmenityAccess, cancelAmenityBooking);

module.exports = router;
