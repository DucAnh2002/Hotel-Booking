import React, { useEffect, useMemo, useState } from "react";
import { Header } from "../components/layout/Header";
import {
  Sparkles,
  Dumbbell,
  Waves,
  Calendar,
  AlertCircle,
  MoreHorizontal,
  Check,
  X,
  TrendingUp,
  Plus,
  RefreshCw,
  Clock,
  User,
  DoorOpen,
  Loader2,
} from "lucide-react";

import { useAuthApi } from "../hooks/User/useAuth";
import { useAmenityBookings } from "../hooks/Amenity/useAmenityBookings";
import { amenityBookingApi } from "../api/amenityBooking.api";

import type {
  AmenityCategory,
  AmenityBooking,
} from "../types/amenityBooking.types";

// =====================================================
// HELPERS
// =====================================================

const getLocalDate = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (date: string) => {
  if (!date) return "";

  const [year, month, day] = date.split("-");

  return `${day}/${month}/${year}`;
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
};

const getStatusLabel = (status: AmenityBooking["status"]) => {
  const labels = {
    pending: "Chờ duyệt",
    confirmed: "Đã xác nhận",
    cancelled: "Đã hủy",
    completed: "Hoàn thành",
  };

  return labels[status];
};

const getStatusClass = (status: AmenityBooking["status"]) => {
  const classes = {
    pending: "bg-amber-100 text-amber-700",
    confirmed: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-rose-100 text-rose-700",
    completed: "bg-blue-100 text-blue-700",
  };

  return classes[status];
};

// =====================================================
// COMPONENT
// =====================================================

export const AmenitiesPage: React.FC = () => {
  // Auth0 API interceptor
  useAuthApi();

  // ---------------------------------------------------
  // STATE
  // ---------------------------------------------------

  const [activeTab, setActiveTab] = useState<AmenityCategory>("SPA");

  const [selectedDate, setSelectedDate] = useState(getLocalDate());

  const [showCreateModal, setShowCreateModal] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    guestName: "",
    roomNumber: "",
    amenityId: "",
    date: getLocalDate(),
    startTime: "09:00",
    endTime: "10:00",
  });

  // ---------------------------------------------------
  // API HOOK
  // ---------------------------------------------------

  const {
    amenities,
    bookings,
    loading,
    error,
    refresh,
    confirmBooking,
    cancelBooking,
  } = useAmenityBookings(selectedDate);

  // ---------------------------------------------------
  // FILTER AMENITIES
  // ---------------------------------------------------

  const currentAmenities = useMemo(() => {
    return amenities.filter(
      (amenity) => amenity.category === activeTab && amenity.isAvailable,
    );
  }, [amenities, activeTab]);

  // ---------------------------------------------------
  // FILTER BOOKINGS
  // ---------------------------------------------------

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const amenity = booking.amenityId;

      if (typeof amenity === "string") {
        return false;
      }

      return amenity.category === activeTab;
    });
  }, [bookings, activeTab]);

  // ---------------------------------------------------
  // STATISTICS
  // ---------------------------------------------------

  const pendingBookings = filteredBookings.filter(
    (booking) => booking.status === "pending",
  ).length;

  const confirmedBookings = filteredBookings.filter(
    (booking) => booking.status === "confirmed",
  ).length;

  const completedBookings = filteredBookings.filter(
    (booking) => booking.status === "completed",
  ).length;

  const completedValue = filteredBookings
    .filter((booking) => booking.status === "completed")
    .reduce((total, booking) => total + booking.totalPrice, 0);

  const completionRate =
    filteredBookings.length > 0
      ? Math.round((completedBookings / filteredBookings.length) * 100)
      : 0;

  // ---------------------------------------------------
  // FORM AMENITY OPTIONS
  // ---------------------------------------------------

  const formAmenities = useMemo(() => {
    return amenities.filter(
      (amenity) => amenity.category === activeTab && amenity.isAvailable,
    );
  }, [amenities, activeTab]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      amenityId: formAmenities[0]?._id || "",
    }));
  }, [formAmenities]);

  // ---------------------------------------------------
  // CREATE BOOKING
  // ---------------------------------------------------

  const handleCreateBooking = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!formData.amenityId) {
      window.alert("Vui lòng chọn dịch vụ.");
      return;
    }

    try {
      setSubmitting(true);

      await amenityBookingApi.createBooking({
        guestName: formData.guestName.trim(),
        roomNumber: formData.roomNumber.trim(),
        amenityId: formData.amenityId,
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
      });

      window.alert("Tạo lịch đặt thành công.");

      setShowCreateModal(false);

      setFormData({
        guestName: "",
        roomNumber: "",
        amenityId: formAmenities[0]?._id || "",
        date: selectedDate,
        startTime: "09:00",
        endTime: "10:00",
      });

      // Nếu đặt lịch đúng ngày đang xem thì refresh danh sách.
      if (formData.date === selectedDate) {
        await refresh();
      } else {
        setSelectedDate(formData.date);
      }
    } catch (err: any) {
      window.alert(err.response?.data?.message || "Không thể tạo lịch đặt.");
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------------------------------------------
  // CHANGE BOOKING STATUS
  // ---------------------------------------------------

  const handleStatusChange = async (
    bookingId: string,
    newStatus: "confirmed" | "cancelled",
  ) => {
    try {
      setActionLoadingId(bookingId);

      if (newStatus === "confirmed") {
        await confirmBooking(bookingId);
        window.alert("Xác nhận lịch đặt thành công.");
      } else {
        await cancelBooking(bookingId);
        window.alert("Hủy lịch đặt thành công.");
      }

      await refresh();
    } catch (err: any) {
      window.alert(
        err.response?.data?.message ||
          "Không thể cập nhật trạng thái lịch đặt.",
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  // ---------------------------------------------------
  // TABS
  // ---------------------------------------------------

  const tabs = [
    {
      id: "SPA",
      label: "Thượng Uyển Spa & Wellness",
      icon: Sparkles,
    },
    {
      id: "GYM",
      label: "Phòng Gym & Yoga Studio",
      icon: Dumbbell,
    },
    {
      id: "POOL",
      label: "Hồ Bơi Vô Cực & Cabana",
      icon: Waves,
    },
  ] as const;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="pl-64 pt-16 min-h-screen bg-slate-50 p-8">
      {/* HEADER */}
      <Header
        title="Đặt Lịch Tiện Ích & Spa"
        actions={[
          {
            label: "Tạo Lịch Đặt",
            onClick: () => setShowCreateModal(true),
            variant: "primary",
          },
        ]}
      />

      {/* DATE FILTER */}
      <div className="flex justify-end mb-5">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
          <Calendar size={16} className="text-slate-500" />

          <input
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            className="text-sm outline-none text-slate-700"
          />
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
          <span>{error}</span>

          <button
            onClick={refresh}
            className="flex items-center gap-2 font-semibold"
          >
            <RefreshCw size={15} />
            Thử lại
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {/* TOTAL BOOKINGS */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Tổng Lịch Đặt
            </span>

            <div className="text-2xl font-bold text-slate-900 mt-1">
              {loading ? "..." : filteredBookings.length}
            </div>

            <span className="text-xs text-slate-400 font-medium mt-1 inline-block">
              {formatDate(selectedDate)}
            </span>
          </div>

          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Calendar size={22} />
          </div>
        </div>

        {/* CONFIRMED */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Đã Xác Nhận
            </span>

            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {loading ? "..." : confirmedBookings}
            </div>

            <span className="text-xs text-slate-400 font-medium mt-1 inline-block">
              Lịch được duyệt
            </span>
          </div>

          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Check size={22} />
          </div>
        </div>

        {/* PENDING */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Yêu Cầu Chờ Duyệt
            </span>

            <div className="text-2xl font-bold text-amber-600 mt-1">
              {loading ? "..." : pendingBookings}
            </div>

            <span className="text-xs text-slate-400 font-medium mt-1 inline-block">
              Cần xử lý
            </span>
          </div>

          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <AlertCircle size={22} />
          </div>
        </div>

        {/* COMPLETED VALUE */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500">
              Giá Trị Dịch Vụ Hoàn Thành
            </span>

            <div className="text-xl font-bold text-emerald-600 mt-1">
              {loading ? "..." : formatCurrency(completedValue)}
            </div>

            <span className="text-xs text-slate-400 font-medium mt-1 inline-block">
              Tỷ lệ hoàn thành: {completionRate}%
            </span>
          </div>

          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <TrendingUp size={22} />
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex overflow-x-auto border-b border-slate-200 mb-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AmenityCategory)}
              className={`flex items-center gap-2 px-5 py-3 text-xs font-bold whitespace-nowrap transition-all border-b-2 -mb-px ${
                isActive
                  ? "border-blue-600 text-blue-600 bg-white rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-12 gap-6">
        {/* AVAILABILITY */}
        <div className="col-span-12 lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
            <h3 className="font-bold text-slate-800 text-sm">
              Lịch Giường & Khung Giờ
            </h3>

            <Clock size={17} className="text-slate-400" />
          </div>

          {currentAmenities.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle size={28} className="mx-auto text-slate-300 mb-2" />

              <p className="text-xs text-slate-400">
                Chưa có dịch vụ thuộc danh mục này.
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-500 mb-3">
                Dịch vụ:{" "}
                <span className="font-semibold text-slate-700">
                  {currentAmenities[0].name}
                </span>
              </p>

              <div className="space-y-3">
                {filteredBookings.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Chưa có lượt đặt nào trong ngày này.
                  </p>
                ) : (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-xs text-slate-600">
                      Có {filteredBookings.length} lịch đặt thuộc danh mục này.
                    </p>

                    <p className="text-xs text-slate-400 mt-1">
                      Xem chi tiết khung giờ trong bảng lịch đặt.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* BOOKING TABLE */}
        <div className="col-span-12 lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Danh Sách Lịch Đặt
              </h3>

              <p className="text-xs text-slate-400 mt-1">
                {formatDate(selectedDate)} · {filteredBookings.length} lịch
              </p>
            </div>

            <button
              onClick={refresh}
              disabled={loading}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-50"
              title="Làm mới"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-400">
              <Loader2 size={18} className="animate-spin" />
              Đang tải dữ liệu...
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="text-center p-12">
              <Calendar size={32} className="mx-auto text-slate-300 mb-3" />

              <p className="text-sm font-semibold text-slate-600">
                Chưa có lịch đặt
              </p>

              <p className="text-xs text-slate-400 mt-1">
                Không tìm thấy lịch đặt cho danh mục và ngày đã chọn.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 font-bold uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Mã & Khách hàng</th>
                    <th className="p-3">Dịch vụ & Khung giờ</th>
                    <th className="p-3">Trạng thái</th>
                    <th className="p-3 text-right">Thao tác</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.map((booking) => (
                    <tr key={booking._id} className="hover:bg-slate-50">
                      <td className="p-3 font-medium">
                        <div className="font-bold text-slate-900 font-mono">
                          {booking.bookingCode}
                        </div>

                        <div className="text-slate-500 flex items-center gap-1 mt-1">
                          <DoorOpen size={12} />
                          P.{booking.roomNumber}
                        </div>

                        <div className="text-slate-500 flex items-center gap-1 mt-1">
                          <User size={12} />
                          {booking.guestName}
                        </div>
                      </td>

                      <td className="p-3">
                        <div className="font-semibold text-slate-800">
                          {booking.serviceName}
                        </div>

                        <div className="text-slate-400 mt-1 flex items-center gap-1">
                          <Clock size={12} />
                          {booking.startTime} - {booking.endTime}
                        </div>

                        <div className="text-emerald-600 font-semibold mt-1">
                          {formatCurrency(booking.totalPrice)}
                        </div>
                      </td>

                      <td className="p-3">
                        <span
                          className={`inline-flex px-2 py-1 rounded-md text-[10px] font-bold ${getStatusClass(
                            booking.status,
                          )}`}
                        >
                          {getStatusLabel(booking.status)}
                        </span>
                      </td>

                      <td className="p-3 text-right">
                        {booking.status === "pending" ? (
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() =>
                                handleStatusChange(booking._id, "confirmed")
                              }
                              disabled={actionLoadingId === booking._id}
                              title="Xác nhận"
                              className="p-2 bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 disabled:opacity-50"
                            >
                              {actionLoadingId === booking._id ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Check size={14} />
                              )}
                            </button>

                            <button
                              onClick={() =>
                                handleStatusChange(booking._id, "cancelled")
                              }
                              disabled={actionLoadingId === booking._id}
                              title="Hủy lịch"
                              className="p-2 bg-rose-100 text-rose-700 rounded hover:bg-rose-200 disabled:opacity-50"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <MoreHorizontal
                            size={16}
                            className="text-slate-400 ml-auto"
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* CREATE BOOKING MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Tạo Lịch Đặt Tiện Ích
                </h2>

                <p className="text-xs text-slate-400 mt-1">
                  Nhập thông tin khách hàng và dịch vụ.
                </p>
              </div>

              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Họ tên khách hàng
                </label>

                <input
                  required
                  value={formData.guestName}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      guestName: event.target.value,
                    }))
                  }
                  placeholder="Nguyễn Văn A"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Số phòng
                </label>

                <input
                  required
                  value={formData.roomNumber}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      roomNumber: event.target.value,
                    }))
                  }
                  placeholder="502"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Dịch vụ
                </label>

                <select
                  required
                  value={formData.amenityId}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      amenityId: event.target.value,
                    }))
                  }
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Chọn dịch vụ</option>

                  {formAmenities.map((amenity) => (
                    <option key={amenity._id} value={amenity._id}>
                      {amenity.name} - {formatCurrency(amenity.price)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ngày đặt
                </label>

                <input
                  required
                  type="date"
                  min={getLocalDate()}
                  value={formData.date}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      date: event.target.value,
                    }))
                  }
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Giờ bắt đầu
                  </label>

                  <input
                    required
                    type="time"
                    value={formData.startTime}
                    onChange={(event) =>
                      setFormData((prev) => ({
                        ...prev,
                        startTime: event.target.value,
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Giờ kết thúc
                  </label>

                  <input
                    required
                    type="time"
                    value={formData.endTime}
                    onChange={(event) =>
                      setFormData((prev) => ({
                        ...prev,
                        endTime: event.target.value,
                      }))
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Đóng
                </button>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    formAmenities.length === 0 ||
                    !formData.amenityId
                  }
                  className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <Plus size={15} />
                      Tạo lịch đặt
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
