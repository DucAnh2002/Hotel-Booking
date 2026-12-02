const RoomUnit = require("../models/roomUnitModel");
const Booking = require("../models/bookingModel");

const allocateRoomUnit = async ({
  roomId,
  checkInDate,
  checkOutDate,
  session,
}) => {
  // 1. Lấy các phòng vật lý còn hoạt động và đủ điều kiện vận hành
  const roomUnits = await RoomUnit.find({
    roomId,
    isActive: true,
    status: "available",
  })
    .sort({ floor: 1, roomNumber: 1 })
    .session(session)
    .lean();
  console.log("========== ALLOCATION DEBUG ==========");
  console.log("Requested roomId:", roomId);
  console.log("Requested checkIn:", checkInDate);
  console.log("Requested checkOut:", checkOutDate);

  console.log("Eligible RoomUnits:", roomUnits.length);

  console.log(
    "RoomUnits:",
    roomUnits.map((unit) => ({
      id: unit._id,
      roomId: unit.roomId,
      roomNumber: unit.roomNumber,
      status: unit.status,
      isActive: unit.isActive,
      allocationVersion: unit.allocationVersion,
    })),
  );
  if (roomUnits.length === 0) {
    return null;
  }

  // 2. Lấy các booking giao với khoảng ngày khách yêu cầu
  const roomUnitIds = roomUnits.map((unit) => unit._id);

  const conflictingBookings = await Booking.find({
    roomUnitId: { $in: roomUnitIds },
    bookingStatus: { $ne: "cancelled" },
    checkInDate: { $lt: checkOutDate },
    checkOutDate: { $gt: checkInDate },
  })
    .select("roomUnitId")
    .session(session)
    .lean();
  console.log(
    "Conflicting bookings:",
    conflictingBookings.map((booking) => ({
      roomUnitId: booking.roomUnitId,
    })),
  );
  const bookedRoomUnitIds = new Set(
    conflictingBookings.map((booking) => booking.roomUnitId.toString()),
  );

  // 3. Tìm phòng chưa có booking trùng lịch
  for (const roomUnit of roomUnits) {
    if (bookedRoomUnitIds.has(roomUnit._id.toString())) {
      continue;
    }

    // 4. Khóa logic bằng optimistic concurrency
    // Nếu request khác đã cập nhật phòng này, modifiedCount = 0
    const currentVersion = roomUnit.allocationVersion ?? 0;

    const lockResult = await RoomUnit.updateOne(
      {
        _id: roomUnit._id,
        roomId,
        isActive: true,
        status: "available",
        $or: [
          { allocationVersion: currentVersion },
          { allocationVersion: { $exists: false } },
        ],
      },
      { $inc: { allocationVersion: 1 } },
      { session },
    );
    console.log("LOCK RESULT:", {
      roomNumber: roomUnit.roomNumber,
      currentVersion,
      matchedCount: lockResult.matchedCount,
      modifiedCount: lockResult.modifiedCount,
    });

    if (lockResult.modifiedCount === 1) {
      return roomUnit;
    }
  }
  console.log("ALLOCATION FAILED: No RoomUnit could be locked");
  return null;
};

module.exports = allocateRoomUnit;
