import { useQuery } from "@tanstack/react-query";
import { roomApi } from "../../api/room.api";

export const roomKeys = {
  all: ["rooms"] as const,
  detail: (id: string) => ["rooms", id] as const,
};

export function useRoom() {
  return useQuery({
    queryKey: roomKeys.all,
    queryFn: roomApi.getAll,
    staleTime: 5 * 60 * 1000,
  });
}
