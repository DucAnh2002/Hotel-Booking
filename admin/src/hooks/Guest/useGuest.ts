import { useQuery } from "@tanstack/react-query";
import { guestApi } from "../../api/guest.api";
import type { BookingGuestApi, Guest } from "../../types/guest.type";

export const guestQueryKeys = {
  all: ["guests"] as const,
  list: () => [...guestQueryKeys.all, "list"] as const,
};

const getGuestKey = (booking: BookingGuestApi) => {
  return (
    booking.guestEmail?.trim().toLowerCase() ||
    booking.guestPhone?.trim() ||
    booking.userId ||
    `booking-${booking._id}`
  );
};

const mapBookingsToGuests = (bookings: BookingGuestApi[]): Guest[] => {
  const guestMap = new Map<string, Guest>();

  bookings.forEach((booking) => {
    const key = getGuestKey(booking);

    const existing = guestMap.get(key);

    const guestName = booking.guestName?.trim() || "Chưa cập nhật";
    const email = booking.guestEmail?.trim() || "";
    const phone = booking.guestPhone?.trim() || "";

    const roomUnit =
      typeof booking.roomUnitId === "object"
        ? booking.roomUnitId?.roomNumber
        : undefined;

    if (!existing) {
      guestMap.set(key, {
        id: key,
        fullName: guestName,
        email,
        phone,
        bookingCount: booking.bookingStatus === "cancelled" ? 0 : 1,
        totalSpent:
          booking.paymentStatus === "paid" ? booking.totalPrice || 0 : 0,
        currentRoom:
          booking.bookingStatus === "checked_in" ? roomUnit : undefined,
        lastBookingDate: booking.checkInDate,
      });

      return;
    }

    if (booking.guestName?.trim() && existing.fullName === "Chưa cập nhật") {
      existing.fullName = guestName;
    }

    if (!existing.email && email) existing.email = email;
    if (!existing.phone && phone) existing.phone = phone;

    if (booking.bookingStatus !== "cancelled") {
      existing.bookingCount += 1;
    }

    if (booking.paymentStatus === "paid") {
      existing.totalSpent += booking.totalPrice || 0;
    }

    if (booking.bookingStatus === "checked_in" && roomUnit) {
      existing.currentRoom = roomUnit;
    }

    if (
      !existing.lastBookingDate ||
      new Date(booking.checkInDate) > new Date(existing.lastBookingDate)
    ) {
      existing.lastBookingDate = booking.checkInDate;
    }
  });

  return Array.from(guestMap.values()).sort(
    (a, b) => b.bookingCount - a.bookingCount,
  );
};

export const useGuests = () => {
  return useQuery({
    queryKey: guestQueryKeys.list(),
    queryFn: async () => {
      const bookings = await guestApi.getAll();
      return mapBookingsToGuests(bookings);
    },
    staleTime: 30 * 1000,
  });
};
