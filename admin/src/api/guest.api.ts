import { apiClient } from "./axiosClient";
import type { BookingGuestApi } from "../types/guest.type";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const guestApi = {
  getAll: async (): Promise<BookingGuestApi[]> => {
    const res = await apiClient.get<ApiResponse<BookingGuestApi[]>>(
      "/api/v1/bookings/list-bookings",
    );

    return res.data.data;
  },
};
