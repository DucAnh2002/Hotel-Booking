const express = require("express");
const router = express.Router();

const checkJwt = require("../middlewares/checkJwt");
const loadUser = require("../middlewares/loadUser");
const { checkRole } = require("../middlewares/checkRole");

const { getDashboardOverview } = require("../controllers/dashboardController");

router.get(
  "/overview",
  checkJwt,
  loadUser,
  checkRole("admin", "manager"),
  getDashboardOverview,
);

module.exports = router;
