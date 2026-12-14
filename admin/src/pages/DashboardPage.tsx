import React from "react";
import {
  TrendingUp,
  BedDouble,
  UtensilsCrossed,
  Dumbbell,
  UserCheck,
  CheckCircle2,
  Wrench,
  RefreshCw,
} from "lucide-react";

import { useDashboard } from "../hooks/Dashboard/useDashboard";

import { RevenueChart } from "../components/features/dashboard/RevenueChart";

const formatVND = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

export const DashboardPage: React.FC = () => {
  const { data, loading, error, period, setPeriod, refresh } = useDashboard();

  if (loading && !data) {
    return (
      <div className="min-h-screen pl-64 p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 rounded bg-slate-200" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-28 rounded-xl bg-slate-200" />
            ))}
          </div>
          <div className="h-80 rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen pl-64 p-8">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <p className="font-semibold text-rose-700">{error}</p>
          <button
            onClick={refresh}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-white"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const cards = [
    {
      title: "Doanh thu",
      value: formatVND(data.summary.revenue),
      icon: TrendingUp,
      color: "emerald",
    },
    {
      title: "Đặt phòng",
      value: data.summary.bookingCount,
      icon: BedDouble,
      color: "blue",
    },
    {
      title: "Đơn F&B",
      value: data.summary.foodOrderCount,
      icon: UtensilsCrossed,
      color: "amber",
    },
    {
      title: "Tiện ích",
      value:
        data.summary.amenityBookingCount === null
          ? "Chưa có dữ liệu"
          : data.summary.amenityBookingCount,
      icon: Dumbbell,
      color: "purple",
    },
  ];

  const roomStatuses = [
    {
      label: "Đang ở",
      value: data.roomStatus.occupied,
      icon: UserCheck,
      style: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Đang dọn",
      value: data.roomStatus.cleaning,
      icon: CheckCircle2,
      style: "bg-amber-50 text-amber-700",
    },
    {
      label: "Bảo trì",
      value: data.roomStatus.maintenance,
      icon: Wrench,
      style: "bg-rose-50 text-rose-700",
    },
    {
      label: "Còn trống",
      value: data.roomStatus.available,
      icon: BedDouble,
      style: "bg-blue-50 text-blue-700",
    },
  ];

  return (
    <div className="min-h-screen space-y-6 pl-64 p-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">BẢNG ĐIỀU KHIỂN</h1>
          <p className="text-sm text-slate-500">
            Tổng quan hoạt động khách sạn
          </p>
        </div>

        <button
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Làm mới
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {error} Đang hiển thị dữ liệu lần tải trước.
        </div>
      )}

      {/* KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.title}
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {card.value}
                </p>
              </div>

              <div className="rounded-lg bg-slate-100 p-3 text-slate-700">
                <Icon size={24} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              BIỂU ĐỒ DOANH THU
            </h2>
            <p className="text-sm text-slate-500">
              Doanh thu booking đã thanh toán
            </p>
          </div>

          <select
            value={period}
            onChange={(event) =>
              setPeriod(event.target.value as "7d" | "30d" | "month")
            }
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="7d">7 ngày gần nhất</option>
            <option value="30d">30 ngày gần nhất</option>
            <option value="month">Tháng này</option>
          </select>
        </div>

        <RevenueChart data={data.revenueChart} />
      </section>

      {/* Room status and recent bookings */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 border-b pb-3 font-bold text-slate-800">
            TÌNH TRẠNG PHÒNG
          </h2>

          <div className="space-y-3">
            {roomStatuses.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className={`flex items-center justify-between rounded-lg p-3 ${item.style}`}
                >
                  <div className="flex items-center gap-2">
                    <Icon size={18} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>

                  <span className="font-bold">{item.value}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 border-b pb-3 font-bold text-slate-800">
            ĐẶT PHÒNG GẦN ĐÂY
          </h2>

          <div className="divide-y divide-slate-100">
            {data.recentBookings.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Chưa có đặt phòng
              </p>
            ) : (
              data.recentBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium text-slate-800">
                      {booking.guestName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {booking.roomUnitId?.roomNumber ||
                        booking.roomId?.roomType ||
                        "Chưa phân phòng"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800">
                      {formatVND(booking.totalPrice)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {booking.paymentStatus}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent food orders */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 border-b pb-3 font-bold text-slate-800">
          ĐƠN F&B GẦN ĐÂY
        </h2>

        <div className="space-y-3">
          {data.recentFoodOrders.length === 0 ? (
            <p className="text-sm text-slate-400">Chưa có đơn F&B</p>
          ) : (
            data.recentFoodOrders.map((order) => (
              <div
                key={order._id}
                className="flex items-center justify-between rounded-lg bg-slate-50 p-3"
              >
                <div>
                  <p className="font-semibold text-slate-800">
                    {order.orderCode || order._id}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.customerName || "Khách hàng"} · Phòng{" "}
                    {order.roomNumber || "--"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-semibold">
                    {formatVND(order.totalPrice)}
                  </p>
                  <p className="text-xs text-slate-500">{order.status}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Amenities */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-bold text-slate-800">LỊCH TIỆN ÍCH SẮP TỚI</h2>

        <p className="text-sm text-slate-500">
          Chưa có dữ liệu lịch đặt tiện ích. Cần xây dựng AmenityBooking Model
          và API đặt tiện ích để hiển thị khu vực này.
        </p>
      </section>
    </div>
  );
};
