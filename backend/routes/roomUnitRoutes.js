const express = require("express");
const router = express.Router();

const checkJwt = require("../middlewares/checkJwt");
const loadUser = require("../middlewares/loadUser");
const { checkRole } = require("../middlewares/checkRole");

const {
  getAllRoomUnits,
  getRoomUnitById,
  createRoomUnit,
  updateRoomUnit,
  updateRoomUnitStatus,
  deleteRoomUnit,
} = require("../controllers/roomUnitController");

const roomReadAccess = [
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "reception"),
];

const roomManageAccess = [checkJwt, loadUser, checkRole("admin", "manager")];

const roomStatusAccess = [
  checkJwt,
  loadUser,
  checkRole("admin", "manager", "reception"),
];

router.get("/", ...roomReadAccess, getAllRoomUnits);
router.get("/:id", ...roomReadAccess, getRoomUnitById);

router.post("/", ...roomManageAccess, createRoomUnit);
router.put("/:id", ...roomManageAccess, updateRoomUnit);
router.patch("/:id/status", ...roomStatusAccess, updateRoomUnitStatus);
router.delete("/:id", ...roomManageAccess, deleteRoomUnit);

module.exports = router;
