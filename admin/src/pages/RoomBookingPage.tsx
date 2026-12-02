import React, { useMemo, useState } from "react";
import { toast } from "react-toastify";
import axios from "axios";

import { Header } from "../components/layout/Header";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useRoomBookingData } from "../hooks/Room/useRoomBookingData";
import { useChecking } from "../hooks/Room/useChecking";
import { useCheckout } from "../hooks/Room/useCheckout";
import RoomUnitCreateModal from "../components/features/room/RoomUnitCreateModal";
import RoomTypeCreateModal from "../components/features/room/RoomTypeCreateModal";
import RoomDetailModal from "../components/features/room/RoomDetailModal";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../api/axiosClient";

import type { RoomDisplayStatus, RoomBookingView } from "../types";
import {
  User,
  Clock,
  LogIn,
  LogOut,
  Wrench,
  Sparkles,
  Filter,
  BedDouble,
  RefreshCw,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

interface RoomTypeOption {
  _id: string;
  roomType: string;
}

type StatusFilter = "all" | RoomDisplayStatus;
type TypeFilter = string;

const statusFilters: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "occupied", label: "Có khách" },
  { id: "reserved", label: "Đã đặt" },
  { id: "upcoming", label: "Sắp nhận phòng" },
  { id: "vacant", label: "Trống" },
  { id: "cleaning", label: "Đang dọn" },
  { id: "maintenance", label: "Bảo trì" },
];

const formatDate = (date?: string) => {
  if (!date) return "--";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return "Đã xảy ra lỗi. Vui lòng thử lại.";
};

// #LUONG CHINH
export const RoomBookingPage: React.FC = () => {
  const { data: roomTypes = [], isLoading: isLoadingRoomTypes } = useQuery<
    RoomTypeOption[]
  >({
    queryKey: ["room", "types"],
    queryFn: async () => {
      const response = await apiClient.get("/api/v1/rooms/list-room");
      return response.data.data;
    },
  });

  const [selectedRoom, setSelectedRoom] = useState<RoomBookingView | null>(
    null,
  );

  const [isCreateRoomUnitOpen, setIsCreateRoomUnitOpen] = useState(false);
  const [isCreateRoomTypeOpen, setIsCreateRoomTypeOpen] = useState(false);
  // Lấy dữ liệu thật từ RoomUnit + Booking + Room
  const { rooms, isLoading, isError, error, refetch } = useRoomBookingData();

  // Mutations Check-in / Check-out
  const checkInMutation = useChecking();
  const checkOutMutation = useCheckout();

  // Bộ lọc
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  // Trạng thái đang xử lý của từng phòng
  const [processingRoomId, setProcessingRoomId] = useState<string | null>(null);

  // Lọc dữ liệu phòng
  const filteredRooms = useMemo(() => {
    return rooms.filter((room: RoomBookingView) => {
      const matchStatus =
        statusFilter === "all" || room.status === statusFilter;

      const matchType =
        typeFilter === "all" ||
        room.roomType.trim().toLowerCase() === typeFilter.trim().toLowerCase();

      return matchStatus && matchType;
    });
  }, [rooms, statusFilter, typeFilter]);

  // Thống kê tổng số phòng
  const occupiedCount = rooms.filter(
    (room) => room.status === "occupied",
  ).length;

  const vacantCount = rooms.filter((room) => room.status === "vacant").length;

  const cleaningCount = rooms.filter(
    (room) => room.status === "cleaning",
  ).length;

  const maintenanceCount = rooms.filter(
    (room) => room.status === "maintenance",
  ).length;

  const reservedCount = rooms.filter(
    (room) => room.status === "reserved",
  ).length;

  const occupancyRate =
    rooms.length > 0 ? ((occupiedCount / rooms.length) * 100).toFixed(0) : "0";

  // Check-in
  const handleCheckIn = async (room: RoomBookingView) => {
    if (!room.bookingId) {
      toast.warning(
        "Không tìm thấy booking của phòng này. Vui lòng kiểm tra lại dữ liệu.",
      );
      return;
    }

    const confirmed = toast.success(
      `Xác nhận Check-in cho phòng ${room.roomNumber}?`,
    );

    if (!confirmed) return;

    try {
      await checkInMutation.mutateAsync(room.bookingId);

      toast.success(`Check-in phòng ${room.roomNumber} thành công!`);

      return true;
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || "Không thể Check-in"
        : "Đã xảy ra lỗi khi Check-in";

      toast.error(message);

      return false;
    }
  };

  // Check-out
  const handleCheckOut = async (room: RoomBookingView) => {
    if (!room.bookingId) {
      toast.warning(
        "Không tìm thấy booking của phòng này. Vui lòng kiểm tra lại dữ liệu.",
      );
      return;
    }

    const confirmed = toast.success(
      `Xác nhận Check-out cho phòng ${room.roomNumber}? Phòng sẽ chuyển sang trạng thái chờ dọn dẹp.`,
    );

    if (!confirmed) return;

    try {
      await checkOutMutation.mutateAsync(room.bookingId);

      toast.success(`Check-out phòng ${room.roomNumber} thành công!`);

      return true;
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || "Không thể Check-out"
        : "Đã xảy ra lỗi khi Check-out";

      toast.error(message);

      return false;
    }
  };

  // Loading
  if (isLoading) {
    return (
      <div className="pl-64 pt-16 min-h-screen bg-slate-50 p-8">
        <Header title="Quản lý & Sơ đồ Phòng" />

        <div className="flex flex-col items-center justify-center py-32">
          <RefreshCw size={32} className="text-blue-600 animate-spin mb-4" />

          <p className="text-sm font-medium text-slate-600">
            Đang tải dữ liệu phòng...
          </p>
        </div>
      </div>
    );
  }

  // Error
  if (isError) {
    return (
      <div className="pl-64 pt-16 min-h-screen bg-slate-50 p-8">
        <Header title="Quản lý & Sơ đồ Phòng" />

        <div className="bg-white border border-rose-200 rounded-xl p-8 text-center mt-8">
          <AlertCircle size={40} className="text-rose-500 mx-auto mb-3" />

          <h3 className="text-lg font-bold text-slate-800">
            Không thể tải dữ liệu phòng
          </h3>

          <p className="text-sm text-slate-500 mt-2 mb-5">
            {getErrorMessage(error)}
          </p>

          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg"
          >
            <RefreshCw size={15} />
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pl-64 pt-16 min-h-screen bg-slate-50 p-8">
      <Header
        title="Quản lý & Sơ đồ Phòng"
        actions={[
          {
            label: "Thêm loại phòng",
            variant: "add-room-type",
            onClick: () => setIsCreateRoomTypeOpen(true),
          },
          {
            label: "Thêm phòng",
            variant: "add-room",
            onClick: () => setIsCreateRoomUnitOpen(true),
          },
        ]}
      />

      {/* Thống kê nhanh */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {/* Phòng đang có khách */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Phòng Đang Có Khách
            </span>

            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {occupiedCount} phòng
            </div>

            <span className="text-xs text-slate-400 mt-1 inline-block">
              Công suất {occupancyRate}%
            </span>
          </div>

          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <User size={22} />
          </div>
        </div>

        {/* Phòng trống */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Phòng Trống Sẵn Sàng
            </span>

            <div className="text-2xl font-bold text-slate-800 mt-1">
              {vacantCount} phòng
            </div>

            <span className="text-xs text-emerald-600 font-medium mt-1 inline-block">
              Có thể nhận khách
            </span>
          </div>

          <div className="p-3 bg-slate-100 text-slate-600 rounded-xl">
            <BedDouble size={22} />
          </div>
        </div>

        {/* Phòng đang dọn */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Đang Dọn / Vệ Sinh
            </span>

            <div className="text-2xl font-bold text-amber-600 mt-1">
              {cleaningCount} phòng
            </div>

            <span className="text-xs text-amber-600 font-medium mt-1 inline-block">
              Chờ hoàn thành vệ sinh
            </span>
          </div>

          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Sparkles size={22} />
          </div>
        </div>

        {/* Phòng bảo trì */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Bảo Trì / Khóa Phòng
            </span>

            <div className="text-2xl font-bold text-rose-600 mt-1">
              {maintenanceCount} phòng
            </div>

            <span className="text-xs text-rose-500 font-medium mt-1 inline-block">
              Đang xử lý kỹ thuật
            </span>
          </div>

          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <Wrench size={22} />
          </div>
        </div>
      </div>

      {/* Tổng quan booking */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-2">
          <span className="text-xs text-blue-600 font-medium">
            Đã đặt trong khung giờ hiện tại:{" "}
          </span>
          <span className="text-sm font-bold text-blue-700">
            {reservedCount} phòng
          </span>
        </div>

        <div className="text-xs text-slate-400">
          Tổng số phòng đang quản lý: {rooms.length}
        </div>
      </div>

      {/* Thanh lọc */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Filter size={16} className="text-slate-400" />

          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Lọc Trạng Thái:
          </span>

          <div className="flex flex-wrap gap-1.5 ml-2">
            {statusFilters.map((btn) => (
              <button
                key={btn.id}
                onClick={() => setStatusFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  statusFilter === btn.id
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Hạng Phòng:
          </span>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            disabled={isLoadingRoomTypes}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="all">Tất cả hạng phòng</option>

            {roomTypes.map((type) => (
              <option key={type._id} value={type.roomType}>
                {type.roomType}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Danh sách phòng */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <BedDouble size={36} className="text-slate-300 mx-auto mb-3" />

          <h3 className="font-semibold text-slate-700">Không tìm thấy phòng</h3>

          <p className="text-sm text-slate-400 mt-1">
            Không có phòng phù hợp với bộ lọc hiện tại.
          </p>

          <button
            onClick={() => {
              setStatusFilter("all");
              setTypeFilter("all");
            }}
            className="text-sm text-blue-600 font-semibold mt-4 hover:underline"
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredRooms.map((room) => {
            const isProcessing = processingRoomId === room.id;

            return (
              <div
                key={room.id}
                className="group relative bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-blue-400 transition flex flex-col justify-between min-h-44"
              >
                {/* Thông tin phòng */}
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                      Phòng
                    </span>

                    <h3 className="text-xl font-bold text-slate-900">
                      {room.roomNumber}
                    </h3>

                    <span className="text-[11px] font-medium text-slate-400">
                      {room.roomType}
                    </span>
                  </div>

                  <StatusBadge status={room.status} />
                </div>

                {/* Chi tiết trạng thái */}
                <div className="my-3">
                  {room.status === "occupied" && (
                    <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <User size={13} className="text-blue-600" />

                        <span className="truncate">
                          {room.guestName || "Khách đặt phòng"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Clock size={11} className="text-slate-400" />

                        <span>Lưu trú: {room.nights ?? "--"} đêm</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <CalendarDays size={11} className="text-slate-400" />

                        <span>Trả phòng: {formatDate(room.checkOutDate)}</span>
                      </div>
                    </div>
                  )}

                  {room.status === "reserved" && (
                    <div className="p-2.5 bg-blue-50 rounded-lg border border-blue-100 space-y-1">
                      <div className="text-xs font-semibold text-blue-700">
                        Booking đã xác nhận
                      </div>

                      <div className="text-[11px] text-blue-600">
                        Check-in: {formatDate(room.checkInDate)}
                      </div>

                      <div className="text-[11px] text-blue-600">
                        Check-out: {formatDate(room.checkOutDate)}
                      </div>
                    </div>
                  )}

                  {room.status === "cleaning" && (
                    <p className="text-xs text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200 flex items-center gap-1.5">
                      <Sparkles size={14} className="text-amber-600 shrink-0" />

                      <span className="truncate">
                        {room.notes || "Đang vệ sinh"}
                      </span>
                    </p>
                  )}

                  {room.status === "maintenance" && (
                    <p className="text-xs text-rose-800 bg-rose-50 p-2 rounded-lg border border-rose-200 flex items-center gap-1.5">
                      <Wrench size={14} className="text-rose-600 shrink-0" />

                      <span className="truncate">
                        {room.notes || "Bảo trì thiết bị"}
                      </span>
                    </p>
                  )}

                  {room.status === "vacant" && (
                    <p className="text-xs text-slate-400 italic py-2">
                      Sẵn sàng nhận khách mới
                    </p>
                  )}
                </div>

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-[2px] rounded-xl opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 p-3 z-10">
                  {room.status === "reserved" && (
                    <button
                      onClick={() => handleCheckIn(room)}
                      disabled={isProcessing}
                      className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow transition"
                    >
                      <LogIn size={14} />
                      {isProcessing ? "Đang xử lý..." : "Check-in"}
                    </button>
                  )}

                  {room.status === "occupied" && (
                    <button
                      onClick={() => handleCheckOut(room)}
                      disabled={isProcessing}
                      className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow transition"
                    >
                      <LogOut size={14} />
                      {isProcessing ? "Đang xử lý..." : "Check-out"}
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedRoom(room)}
                    className="bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg shadow transition"
                  >
                    Chi tiết
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <RoomUnitCreateModal
        isOpen={isCreateRoomUnitOpen}
        onClose={() => setIsCreateRoomUnitOpen(false)}
        onCreated={() => {
          refetch();
        }}
      />

      <RoomTypeCreateModal
        isOpen={isCreateRoomTypeOpen}
        onClose={() => setIsCreateRoomTypeOpen(false)}
        onCreated={() => {
          refetch();
        }}
      />

      <RoomDetailModal
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onCheckIn={async (room) => {
          await handleCheckIn(room);
          setSelectedRoom(null);
        }}
        onCheckOut={async (room) => {
          await handleCheckOut(room);
          setSelectedRoom(null);
        }}
        onUpdated={() => {
          refetch();
        }}
      />
    </div>
  );
};
