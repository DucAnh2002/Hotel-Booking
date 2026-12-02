import { useQuery } from "@tanstack/react-query";
import { roomApi } from "../../api/room.api";

export const roomKeys = {
  all: ["rooms"] as const,
  lists: () => [...roomKeys.all, "list"] as const,
};

export function useRoomList() {
  return useQuery({
    queryKey: roomKeys.lists(),
    queryFn: roomApi.getAll,
    staleTime: 5 * 60 * 1000,
  });
}
