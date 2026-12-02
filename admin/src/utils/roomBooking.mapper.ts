import type { Booking, Room, RoomBookingView, RoomUnit } from "../types";

// Lấy ID dù dữ liệu là ObjectId dạng string hay object đã populate.
const getId = (
  value: string | { _id: string } | null | undefined,
): string | undefined => {
  if (!value) return undefined;

  return typeof value === "string" ? value : value._id;
};

// Lấy tên loại phòng từ RoomUnit.roomId.
const getRoomType = (roomUnit: RoomUnit, rooms: Room[]): string => {
  if (typeof roomUnit.roomId !== "string") {
    return roomUnit.roomId.roomType;
  }

  return (
    rooms.find((room) => room._id === roomUnit.roomId)?.roomType ??
    "Chưa xác định loại phòng"
  );
};

// Tính số đêm lưu trú.
const getNights = (booking: Booking): number => {
  const checkIn = new Date(booking.checkInDate).getTime();
  const checkOut = new Date(booking.checkOutDate).getTime();

  if (!Number.isFinite(checkIn) || !Number.isFinite(checkOut)) {
    return 0;
  }

  const duration = checkOut - checkIn;

  return Math.max(0, Math.ceil(duration / (1000 * 60 * 60 * 24)));
};

// Kiểm tra ngày hợp lệ.
const getTimestamp = (date: string): number => {
  const timestamp = new Date(date).getTime();

  return Number.isFinite(timestamp) ? timestamp : NaN;
};

export function mapRoomBookingData(
  roomUnits: RoomUnit[],
  bookings: Booking[],
  rooms: Room[],
): RoomBookingView[] {
  const now = Date.now();

  return roomUnits
    .filter((unit) => unit.isActive)
    .map((unit) => {
      // 1. Lấy toàn bộ booking thuộc RoomUnit này.
      const relatedBookings = bookings
        .filter((booking) => {
          const bookingRoomUnitId = getId(booking.roomUnitId);

          return (
            bookingRoomUnitId === unit._id &&
            ["confirmed", "checked_in"].includes(booking.bookingStatus)
          );
        })
        .sort(
          (a, b) => getTimestamp(a.checkInDate) - getTimestamp(b.checkInDate),
        );

      // 2. Booking đã check-in luôn được ưu tiên.
      const checkedInBooking = relatedBookings.find(
        (booking) => booking.bookingStatus === "checked_in",
      );

      // 3. Booking confirmed đang trong khoảng lưu trú.
      const currentReservation = relatedBookings.find((booking) => {
        if (booking.bookingStatus !== "confirmed") return false;

        const checkIn = getTimestamp(booking.checkInDate);
        const checkOut = getTimestamp(booking.checkOutDate);

        return (
          Number.isFinite(checkIn) &&
          Number.isFinite(checkOut) &&
          checkIn <= now &&
          now < checkOut
        );
      });

      // 4. Booking confirmed có ngày nhận phòng trong tương lai.
      const upcomingReservation = relatedBookings.find((booking) => {
        if (booking.bookingStatus !== "confirmed") return false;

        const checkIn = getTimestamp(booking.checkInDate);
        const checkOut = getTimestamp(booking.checkOutDate);

        return (
          Number.isFinite(checkIn) &&
          Number.isFinite(checkOut) &&
          checkIn > now &&
          checkOut > now
        );
      });

      // Booking dùng để hiển thị thông tin khách và ngày lưu trú.
      const displayBooking =
        checkedInBooking ?? currentReservation ?? upcomingReservation;

      // 5. Xác định trạng thái hiển thị.
      let status: RoomBookingView["status"] = "vacant";

      if (checkedInBooking) {
        // Khách đã nhận phòng.
        status = "occupied";
      } else if (unit.status === "maintenance") {
        // Phòng đang bảo trì.
        status = "maintenance";
      } else if (unit.status === "cleaning") {
        // Phòng đang chờ dọn.
        status = "cleaning";
      } else if (currentReservation) {
        // Đã đến ngày lưu trú nhưng khách chưa check-in.
        status = "reserved";
      } else if (upcomingReservation) {
        // Có booking tương lai.
        status = "upcoming";
      } else {
        // Không có booking còn hiệu lực.
        status = "vacant";
      }

      return {
        id: unit._id,
        roomNumber: unit.roomNumber,
        roomType: getRoomType(unit, rooms),
        status,

        guestName: displayBooking?.guestName,
        guestEmail: displayBooking?.guestEmail,
        guestPhone: displayBooking?.guestPhone,

        checkInDate: displayBooking?.checkInDate,
        checkOutDate: displayBooking?.checkOutDate,

        nights: displayBooking ? getNights(displayBooking) : undefined,

        notes: unit.notes,
        bookingId: displayBooking?._id,
      };
    });
}
