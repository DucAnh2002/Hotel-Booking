import { apiClient } from "./axiosClient";
import type { ApiResponse, Room } from "../types";

export const roomApi = {
  getAll: async (): Promise<Room[]> => {
    const response = await apiClient.get<ApiResponse<Room[]>>(
      "/api/v1/rooms/list-room",
    );
    return response.data.data;
  },

  getById: async (id: string): Promise<Room> => {
    const response = await apiClient.get<ApiResponse<Room>>(
      `/api/v1/rooms/${id}`,
    );
    return response.data.data;
  },
};
