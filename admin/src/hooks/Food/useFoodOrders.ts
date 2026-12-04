import { useQuery } from "@tanstack/react-query";
import { foodOrderApi } from "../../api/foodOrder.api";

export const useFoodOrders = () => {
  return useQuery({
    queryKey: ["food-orders", "list"],
    queryFn: foodOrderApi.getAll,
    staleTime: 30 * 1000,
  });
};
