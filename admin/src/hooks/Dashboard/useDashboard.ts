import { useCallback, useEffect, useState } from "react";
import { getDashboardOverview } from "../../api/dashboard.api";
import type { DashboardOverview } from "../../types/dashboard.types";

type Period = "7d" | "30d" | "month";

export const useDashboard = () => {
  const [period, setPeriod] = useState<Period>("7d");
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await getDashboardOverview(period);
      setData(result);
    } catch (err) {
      console.error("Dashboard API error:", err);
      setError("Không thể tải dữ liệu Dashboard.");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    data,
    loading,
    error,
    period,
    setPeriod,
    refresh: fetchDashboard,
  };
};
