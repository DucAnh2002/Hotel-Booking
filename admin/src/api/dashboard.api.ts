import { apiClient } from "./axiosClient";
import type { DashboardOverview } from "../types/dashboard.types";

export const getDashboardOverview = async (
  period: "7d" | "30d" | "month",
): Promise<DashboardOverview> => {
  const response = await apiClient.get("/api/v1/admin/dashboard/overview", {
    params: { period },
  });

  return response.data.data;
};
