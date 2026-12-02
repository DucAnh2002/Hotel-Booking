import { useQuery } from "@tanstack/react-query";
import { roomUnitApi, type RoomUnitFilters } from "../../api/roomUnit.api";

export const roomUnitKeys = {
  all: ["roomUnits"] as const,
  lists: () => [...roomUnitKeys.all, "list"] as const,
  list: (filters?: RoomUnitFilters) =>
    [...roomUnitKeys.lists(), filters ?? {}] as const,
  detail: (id: string) => [...roomUnitKeys.all, "detail", id] as const,
};

export function useRoomUnits(filters?: RoomUnitFilters) {
  return useQuery({
    queryKey: roomUnitKeys.list(filters),
    queryFn: () => roomUnitApi.getAll(filters),
    staleTime: 30 * 1000,
  });
}
