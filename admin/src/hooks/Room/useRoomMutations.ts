import { useMutation, useQueryClient } from "@tanstack/react-query";

import { roomUnitApi } from "../../api/roomUnit.api";

import type {
  CreateRoomUnitInput,
  UpdateRoomUnitInput,
} from "../../api/roomUnit.api";

import { roomUnitKeys } from "./useRoomUnits";

export function useRoomMutations() {
  const queryClient = useQueryClient();

  const refreshRoomUnits = () =>
    queryClient.invalidateQueries({
      queryKey: roomUnitKeys.all,
    });

  const createRoomUnit = useMutation({
    mutationFn: (payload: CreateRoomUnitInput) => roomUnitApi.create(payload),
    onSuccess: refreshRoomUnits,
  });

  const updateRoomUnit = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateRoomUnitInput;
    }) => roomUnitApi.update(id, payload),
    onSuccess: refreshRoomUnits,
  });

  const updateRoomUnitStatus = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "available" | "cleaning" | "maintenance";
    }) => roomUnitApi.updateStatus(id, status),
    onSuccess: refreshRoomUnits,
  });

  const deleteRoomUnit = useMutation({
    mutationFn: (id: string) => roomUnitApi.delete(id),
    onSuccess: refreshRoomUnits,
  });

  return {
    createRoomUnit,
    updateRoomUnit,
    updateRoomUnitStatus,
    deleteRoomUnit,
  };
}
