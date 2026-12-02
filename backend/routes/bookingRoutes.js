const express = require("express");
const router = express.Router();

const checkJwt = require("../middlewares/checkJwt");
const loadUser = require("../middlewares/loadUser");
const { checkRole } = require("../middlewares/checkRole");

const {
  bookRoom,
  checkInBooking,
  checkOutBooking,
  removeFromBookings,
  getMyBookings,
  listAllBookings,
  ListAllOrders,
} = require("../controllers/bookingController");
//

const adminBookingAccess = [
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "reception"),
];

router.post("/book-room", checkJwt, bookRoom);
router.get("/my-bookings", checkJwt, getMyBookings);

router.delete("/remove/:bookingId", checkJwt, loadUser, removeFromBookings);
router.get("/list-bookings", adminBookingAccess, listAllBookings);
router.get(
  "/list-orders",
  checkJwt,
  loadUser,
  checkRole(["admin", "manager", "restaurant"]),
  ListAllOrders,
);
router.patch("/:bookingId/check-in", adminBookingAccess, checkInBooking);
router.patch("/:bookingId/check-out", adminBookingAccess, checkOutBooking);

module.exports = router;
