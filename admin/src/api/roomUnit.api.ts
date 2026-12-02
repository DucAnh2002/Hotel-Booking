import { apiClient } from "./axiosClient";
import type { ApiResponse, RoomUnit, RoomUnitStatus } from "../types";

export interface RoomUnitFilters {
  roomId?: string;
  status?: RoomUnitStatus;
  floor?: number;
}

export interface CreateRoomUnitInput {
  roomId: string;
  roomNumber: string;
  floor: number;
  status?: RoomUnitStatus;
  notes?: string;
}

export interface UpdateRoomUnitInput {
  roomId?: string;
  roomNumber?: string;
  floor?: number;
  status?: RoomUnitStatus;
  notes?: string;
}

export const roomUnitApi = {
  getAll: async (filters?: RoomUnitFilters): Promise<RoomUnit[]> => {
    const response = await apiClient.get<ApiResponse<RoomUnit[]>>(
      "/api/v1/room-units",
      { params: filters },
    );
    return response.data.data;
  },

  getById: async (id: string): Promise<RoomUnit> => {
    const response = await apiClient.get<ApiResponse<RoomUnit>>(
      `/api/v1/room-units/${id}`,
    );
    return response.data.data;
  },

  create: async (payload: CreateRoomUnitInput): Promise<RoomUnit> => {
    const response = await apiClient.post<ApiResponse<RoomUnit>>(
      "/api/v1/room-units",
      payload,
    );
    return response.data.data;
  },

  update: async (
    id: string,
    payload: UpdateRoomUnitInput,
  ): Promise<RoomUnit> => {
    const response = await apiClient.patch<ApiResponse<RoomUnit>>(
      `/api/v1/room-units/${id}`,
      payload,
    );
    return response.data.data;
  },

  updateStatus: async (
    id: string,
    status: RoomUnitStatus,
  ): Promise<RoomUnit> => {
    const response = await apiClient.patch<ApiResponse<RoomUnit>>(
      `/api/v1/room-units/${id}/status`,
      { status },
    );
    return response.data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/v1/room-units/${id}`);
  },
};
