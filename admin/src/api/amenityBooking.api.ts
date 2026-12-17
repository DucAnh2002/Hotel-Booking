import { apiClient } from "./axiosClient";
import type {
  Amenity,
  AmenityBooking,
  AmenityAvailability,
  ApiResponse,
} from "../types/amenityBooking.types";

const AMENITY_URL = "/api/v1/amenities";
const BOOKING_URL = "/api/v1/amenity-bookings";

export const amenityBookingApi = {
  getAmenities: async () => {
    const response = await apiClient.get<ApiResponse<Amenity[]>>(AMENITY_URL);

    return response.data.data;
  },

  getBookings: async (params?: {
    date?: string;
    status?: string;
    amenityId?: string;
  }) => {
    const response = await apiClient.get<ApiResponse<AmenityBooking[]>>(
      BOOKING_URL,
      { params },
    );

    return response.data.data;
  },

  getAvailability: async (amenityId: string, date: string) => {
    const response = await apiClient.get<ApiResponse<AmenityAvailability>>(
      `${BOOKING_URL}/availability`,
      {
        params: { amenityId, date },
      },
    );

    return response.data.data;
  },

  createBooking: async (payload: {
    guestName: string;
    roomNumber: string;
    amenityId: string;
    date: string;
    startTime: string;
    endTime: string;
  }) => {
    const response = await apiClient.post<ApiResponse<AmenityBooking>>(
      BOOKING_URL,
      payload,
    );

    return response.data.data;
  },

  confirmBooking: async (bookingId: string) => {
    const response = await apiClient.patch<ApiResponse<AmenityBooking>>(
      `${BOOKING_URL}/${bookingId}/confirm`,
    );

    return response.data.data;
  },

  cancelBooking: async (bookingId: string) => {
    const response = await apiClient.patch<ApiResponse<AmenityBooking>>(
      `${BOOKING_URL}/${bookingId}/cancel`,
    );

    return response.data.data;
  },
};
