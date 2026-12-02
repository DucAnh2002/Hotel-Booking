import { useRoomBooking } from "./useRoomBooking";
import { useRoomUnits } from "./useRoomUnits";
import { useRoomList } from "./useRoomList";
import { mapRoomBookingData } from "../../utils/roomBooking.mapper";

export function useRoomBookingData() {
  const bookingQuery = useRoomBooking();
  const roomUnitQuery = useRoomUnits();
  const roomQuery = useRoomList();

  const isLoading =
    bookingQuery.isLoading || roomUnitQuery.isLoading || roomQuery.isLoading;

  const isError =
    bookingQuery.isError || roomUnitQuery.isError || roomQuery.isError;

  const error = bookingQuery.error || roomUnitQuery.error || roomQuery.error;

  const rooms = mapRoomBookingData(
    roomUnitQuery.data ?? [],
    bookingQuery.data ?? [],
    roomQuery.data ?? [],
  );

  const refetch = async () => {
    await Promise.all([
      bookingQuery.refetch(),
      roomUnitQuery.refetch(),
      roomQuery.refetch(),
    ]);
  };

  return {
    rooms,
    isLoading,
    isError,
    error,
    refetch,
  };
}
