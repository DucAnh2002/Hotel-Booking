import { useQuery } from "@tanstack/react-query";
import { bookingApi } from "../../api/booking.api";

export const bookingKeys = {
  all: ["bookings"] as const,
  lists: () => [...bookingKeys.all, "list"] as const,
  detail: (id: string) => [...bookingKeys.all, "detail", id] as const,
};

export function useRoomBooking() {
  return useQuery({
    queryKey: bookingKeys.lists(),
    queryFn: bookingApi.getAll,
    staleTime: 30 * 1000,
  });
}
