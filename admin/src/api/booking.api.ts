import { apiClient } from "./axiosClient";
import type { ApiResponse, Booking } from "../types";

export const bookingApi = {
  getAll: async (): Promise<Booking[]> => {
    const response = await apiClient.get<ApiResponse<Booking[]>>(
      "/api/v1/bookings/list-bookings",
    );

    return response.data.data;
  },

  getMyBookings: async (): Promise<Booking[]> => {
    const response = await apiClient.get<ApiResponse<Booking[]>>(
      "/api/v1/bookings/my-bookings",
    );

    return response.data.data;
  },

  checkIn: async (bookingId: string): Promise<Booking> => {
    const response = await apiClient.patch<ApiResponse<Booking>>(
      `/api/v1/bookings/${bookingId}/check-in`,
    );

    return response.data.data;
  },

  checkOut: async (bookingId: string): Promise<Booking> => {
    const response = await apiClient.patch<ApiResponse<Booking>>(
      `/api/v1/bookings/${bookingId}/check-out`,
    );

    return response.data.data;
  },

  cancel: async (bookingId: string): Promise<void> => {
    await apiClient.delete(`/api/v1/bookings/remove/${bookingId}`);
  },
};
