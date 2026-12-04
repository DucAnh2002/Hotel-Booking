import { apiClient } from "./axiosClient";
import type {
  FoodOrderApi,
  OrderStatus,
  Food,
  CreateStaffFoodOrderInput,
  StaffFoodOrderApi,
  ApiResponse,
} from "../types/foodOrder.type";

export const foodOrderApi = {
  // Lấy toàn bộ đơn hàng
  getAll: async (): Promise<FoodOrderApi[]> => {
    const res = await apiClient.get<ApiResponse<FoodOrderApi[]>>(
      "/api/v1/foods/list-orders",
    );

    return res.data.data;
  },
  // Cập nhật trạng thái đơn hàng
  updateStatus: async (
    orderId: string,
    status: OrderStatus,
  ): Promise<FoodOrderApi> => {
    const res = await apiClient.patch<ApiResponse<FoodOrderApi>>(
      `/api/v1/foods/update-status/${orderId}`,
      { status },
    );

    return res.data.data;
  },
  // Lấy danh sách món ăn
  getFoods: async (): Promise<Food[]> => {
    const res = await apiClient.get<ApiResponse<Food[]>>(
      "/api/v1/foods/list-food",
    );
    return res.data.data;
  },

  // Tạo đơn hàng bởi nhân viên
  createStaffOrder: async (
    payload: CreateStaffFoodOrderInput,
  ): Promise<StaffFoodOrderApi> => {
    const res = await apiClient.post<ApiResponse<StaffFoodOrderApi>>(
      "/api/v1/foods/staff/create-order",
      payload,
    );
    return res.data.data;
  },

  // Thêm móm ăn vào menu
  addFood: async (formData: FormData): Promise<Food> => {
    const res = await apiClient.post<ApiResponse<Food>>(
      "/api/v1/foods/add",
      formData,
    );
    return res.data.data;
  },
};
