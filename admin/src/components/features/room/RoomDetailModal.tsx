import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import axios from "axios";
import {
  Mail,
  Phone,
  X,
  BedDouble,
  CalendarDays,
  User,
  Clock,
  Wrench,
  Sparkles,
  CheckCircle,
  LogIn,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import { apiClient } from "../../../api/axiosClient";
import { StatusBadge } from "../../ui/StatusBadge";
import type { RoomBookingView } from "../../../types";

interface RoomDetailModalProps {
  room: RoomBookingView | null;
  onClose: () => void;
  onCheckIn: (room: RoomBookingView) => void;
  onCheckOut: (room: RoomBookingView) => void;
  onUpdated: () => void;
}

const getDateOnly = (date?: string | Date) => {
  if (!date) return null;

  const parseDate = new Date(date);

  if (Number.isNaN(parseDate.getTime())) return null;

  return new Date(
    parseDate.getFullYear(),
    parseDate.getMonth(),
    parseDate.getDate(),
  ).getTime();
};

const isCheckinDay = (checkInDate?: string) => {
  const today = getDateOnly(new Date());
  const checkIn = getDateOnly(checkInDate);

  return today !== null && checkIn !== null && today === checkIn;
};

const isUpcomingCheckIn = (checkInDate?: string) => {
  const today = getDateOnly(new Date());
  const checkIn = getDateOnly(checkInDate);
  return today !== null && checkIn !== null && today < checkIn;
};
const formatDate = (date?: string) => {
  if (!date) return "--";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
};

const RoomDetailModal = ({
  room,
  onClose,
  onCheckIn,
  onCheckOut,
  onUpdated,
}: RoomDetailModalProps) => {
  const [errorMessage, setErrorMessage] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const statusMutation = useMutation({
    mutationFn: async () => {
      if (!room) throw new Error("Không tìm thấy phòng");

      return apiClient.patch(`/api/v1/room-units/${room.id}/status`, {
        status: "available",
      });
    },
    onSuccess: () => {
      toast.success(
        room?.status === "cleaning"
          ? `Đã hoàn thành clearning phòng ${room.roomNumber}`
          : `Đã hoàn thành bảo trì phòng ${room.roomNumber}`,
      );
      onUpdated();
      onClose();
    },
    onError: (error) => {
      setErrorMessage(
        axios.isAxiosError(error)
          ? error.response?.data?.message ||
              "Không thể cập nhật trạng thái phòng"
          : "Đã xảy ra lỗi, vui lòng thử lại",
      );
    },
  });

  if (!room) return null;
  const canCheckIn =
    room.status === "reserved" && isCheckinDay(room.checkInDate);

  const isUpcoming =
    room.status === "reserved" && isUpcomingCheckIn(room.checkInDate);

  const isOverdue =
    room.status === "reserved" &&
    !isCheckinDay(room.checkInDate) &&
    !isUpcomingCheckIn(room.checkInDate);

  const isProcessing = statusMutation.isPending;

  const handleCompleteStatus = () => {
    setErrorMessage("");
    setShowConfirm(true);
  };

  const confirmCompleteStatus = () => {
    statusMutation.mutate();
  };

  //   const handleCompleteStatus = () => {
  //     const action = room.status === "cleaning" ? "dọn dẹp" : "bảo trì";

  //     if (
  //       !window.confirm(
  //         `Xác nhận phòng ${room.roomNumber} đã hoàn thành ${action}?`,
  //       )
  //     ) {
  //       return;
  //     }

  //     statusMutation.mutate();
  //   };

  const renderStatusAction = () => {
    switch (room.status) {
      case "upcoming":
        return (
          <div className="rounded-lg bg-blue-50 p-3 text-center text-sm font-medium text-blue-700">
            Khách chưa đến ngày nhận phòng. Chưa thể Check-in
          </div>
        );
      case "reserved":
        if (canCheckIn) {
          return (
            <button
              onClick={() => onCheckIn(room)}
              className="flex items-center justify-center gap-2 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <LogIn size={17} />
              Check-in
            </button>
          );
        }
        if (isUpcoming) {
          return (
            <div className="rounded-lg bg-blue-50 p-3 text-center text-sm font-medium text-blue-700">
              Khách chưa đến ngày nhận phòng.
            </div>
          );
        }
        return (
          <div className="rounded-lg bg-amber-50 p-3 text-center text-sm font-medium text-amber-700">
            Đã quá ngày Check-in. Vui lòng kiểm tra booking! Xin cảm ơn!
          </div>
        );

      case "occupied":
        return (
          <button
            onClick={() => onCheckOut(room)}
            className="flex items-center justify-center gap-2 w-full rounded-lg bg-amber-600 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-700"
          >
            <LogOut size={17} />
            Check-out
          </button>
        );

      case "cleaning":
        return (
          <button
            onClick={handleCompleteStatus}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 w-full rounded-lg bg-amber-600 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {isProcessing ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <CheckCircle size={17} />
            )}
            Hoàn thành cleaning
          </button>
        );

      case "maintenance":
        return (
          <button
            onClick={handleCompleteStatus}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 w-full rounded-lg bg-rose-600 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {isProcessing ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <CheckCircle size={17} />
            )}
            Hoàn thành bảo trì
          </button>
        );

      default:
        return (
          <div className="rounded-lg bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-700">
            Phòng sẵn sàng nhận khách mới
          </div>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Chi tiết phòng
            </p>

            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Phòng {room.roomNumber}
            </h2>

            <p className="mt-1 text-sm text-slate-500">{room.roomType}</p>
          </div>

          <div className="flex items-center gap-3">
            <StatusBadge status={room.status} />

            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-5 p-5">
          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-800">
              Thông tin phòng
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <InfoItem
                icon={<BedDouble size={16} />}
                label="Số phòng"
                value={room.roomNumber}
              />

              <InfoItem
                icon={<BedDouble size={16} />}
                label="Hạng phòng"
                value={room.roomType}
              />
            </div>
          </section>

          {/* Booking information */}
          {["upcoming", "reserved", "occupied"].includes(room.status) && (
            <section className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
              <h3 className="mb-3 text-sm font-bold text-blue-800">
                Thông tin lưu trú
              </h3>

              <div className="space-y-3">
                <InfoItem
                  icon={<User size={16} />}
                  label="Khách hàng"
                  value={room.guestName || "Chưa có thông tin"}
                />
                <InfoItem
                  icon={<Mail size={16} />}
                  label="Email"
                  value={room.guestEmail || "Chưa có thông tin"}
                />
                <InfoItem
                  icon={<Phone size={16} />}
                  label="Số điện thoại"
                  value={room.guestPhone || "Chưa có thông tin"}
                />

                <InfoItem
                  icon={<CalendarDays size={16} />}
                  label="Ngày Check-in"
                  value={formatDate(room.checkInDate)}
                />

                <InfoItem
                  icon={<CalendarDays size={16} />}
                  label="Ngày Check-out"
                  value={formatDate(room.checkOutDate)}
                />

                {room.status === "occupied" && (
                  <InfoItem
                    icon={<Clock size={16} />}
                    label="Thời gian lưu trú"
                    value={`${room.nights ?? "--"} đêm`}
                  />
                )}
              </div>
              {isUpcoming && (
                <p className="mt-3 text-xs text-blue-700 ">
                  Phòng đã được đặt. Khách dự kiến nhận phòng vào ngày{" "}
                  {formatDate(room.checkInDate)}
                </p>
              )}
              {canCheckIn && (
                <p className="mt-3 text-xs font-medium text-emerald-700">
                  Hôm nay là ngày nhận phòng. Có thể thực hiện Check-in.
                </p>
              )}

              {/* {room.status === "reserved" && (
                <p className="mt-3 text-xs text-blue-700">
                  Booking đã được xác nhận, khách đang chờ nhận phòng.
                </p>
              )} */}
            </section>
          )}

          {/* Cleaning information */}
          {room.status === "cleaning" && (
            <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-amber-800">
                <Sparkles size={18} />
                Đang vệ sinh phòng
              </div>

              <p className="text-sm text-amber-700">
                {room.notes || "Chưa có ghi chú vệ sinh."}
              </p>
            </section>
          )}

          {/* Maintenance information */}
          {room.status === "maintenance" && (
            <section className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold text-rose-800">
                <Wrench size={18} />
                Đang bảo trì
              </div>

              <p className="text-sm text-rose-700">
                {room.notes || "Chưa có ghi chú bảo trì."}
              </p>
            </section>
          )}

          {errorMessage && (
            <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
              {errorMessage}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 bg-slate-50 p-5">
          {renderStatusAction()}

          <button
            onClick={onClose}
            className="mt-2 w-full rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-200"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

const InfoItem = ({ icon, label, value }: InfoItemProps) => (
  <div className="flex items-start gap-2">
    <span className="mt-0.5 text-slate-400">{icon}</span>

    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="break-words text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  </div>
);

export default RoomDetailModal;
