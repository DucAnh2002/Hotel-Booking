import { useQuery } from "@tanstack/react-query";
import { foodOrderApi } from "../../api/foodOrder.api";

export const foodQueryKeys = {
  all: ["foods"] as const,
  list: () => [...foodQueryKeys.all, "list"] as const,
};

export const useFoods = () => {
  return useQuery({
    queryKey: foodQueryKeys.list(),
    queryFn: foodOrderApi.getFoods,
    staleTime: 5 * 60 * 1000,
  });
};
