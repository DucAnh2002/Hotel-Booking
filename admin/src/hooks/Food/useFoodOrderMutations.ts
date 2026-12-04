import { useMutation, useQueryClient } from "@tanstack/react-query";

import { foodOrderApi } from "../../api/foodOrder.api";
import type { OrderStatus } from "../../types/foodOrder.type";

export const useUpdateFoodOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderId,
      status,
    }: {
      orderId: string;
      status: OrderStatus;
    }) => foodOrderApi.updateStatus(orderId, status),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["food-orders", "list"],
      });
    },
  });
};
