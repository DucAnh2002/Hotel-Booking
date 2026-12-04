import { useMutation, useQueryClient } from "@tanstack/react-query";
import { foodOrderApi } from "../../api/foodOrder.api";
import type { CreateStaffFoodOrderInput } from "../../types/foodOrder.type";

export const useCreateStaffOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateStaffFoodOrderInput) =>
      foodOrderApi.createStaffOrder(payload),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["food-orders"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["foods"],
        }),
      ]);
    },
  });
};
