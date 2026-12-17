import { useCallback, useEffect, useState } from "react";
import { amenityBookingApi } from "../../api/amenityBooking.api";
import type { Amenity, AmenityBooking } from "../../types/amenityBooking.types";

export function useAmenityBookings(date: string) {
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [bookings, setBookings] = useState<AmenityBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [amenityData, bookingData] = await Promise.all([
        amenityBookingApi.getAmenities(),
        amenityBookingApi.getBookings({ date }),
      ]);

      setAmenities(amenityData);
      setBookings(bookingData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể tải dữ liệu tiện ích.",
      );
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const confirmBooking = async (bookingId: string) => {
    const updated = await amenityBookingApi.confirmBooking(bookingId);

    setBookings((prev) =>
      prev.map((booking) => (booking._id === bookingId ? updated : booking)),
    );
  };

  const cancelBooking = async (bookingId: string) => {
    const updated = await amenityBookingApi.cancelBooking(bookingId);

    setBookings((prev) =>
      prev.map((booking) => (booking._id === bookingId ? updated : booking)),
    );
  };

  return {
    amenities,
    bookings,
    loading,
    error,
    refresh: fetchData,
    confirmBooking,
    cancelBooking,
  };
}
