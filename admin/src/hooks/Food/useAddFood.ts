import { useMutation, useQueryClient } from "@tanstack/react-query";
import { foodOrderApi } from "../../api/foodOrder.api";

export const useAddFood = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData: FormData) => foodOrderApi.addFood(formData),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["foods"],
      });
    },
  });
};
