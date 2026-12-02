import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingApi } from "../../api/booking.api";
import { bookingKeys } from "./useRoomBooking";
import { roomUnitKeys } from "./useRoomUnits";

export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => bookingApi.checkOut(bookingId),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: bookingKeys.all,
        }),
        queryClient.invalidateQueries({
          queryKey: roomUnitKeys.all,
        }),
      ]);
    },
  });
}
