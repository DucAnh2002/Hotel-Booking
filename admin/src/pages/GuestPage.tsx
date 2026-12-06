import React, { useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  Repeat,
  Search,
  Mail,
  Phone,
  BedDouble,
} from "lucide-react";

import { Header } from "../components/layout/Header";
import { useGuests } from "../hooks/Guest/useGuest";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

export const GuestsPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: guests = [], isLoading, isError, refetch } = useGuests();

  const filteredGuests = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    if (!keyword) return guests;

    return guests.filter(
      (guest) =>
        guest.fullName.toLowerCase().includes(keyword) ||
        guest.email.toLowerCase().includes(keyword) ||
        guest.phone.includes(keyword),
    );
  }, [guests, searchTerm]);

  const totalGuests = guests.length;

  const currentGuests = guests.filter((guest) => guest.currentRoom).length;

  const returningGuests = guests.filter(
    (guest) => guest.bookingCount > 1,
  ).length;

  const totalRevenue = guests.reduce(
    (total, guest) => total + guest.totalSpent,
    0,
  );

  return (
    <div className="min-h-screen bg-slate-50 p-8 pt-16 pl-64">
      <Header title="Quản lý khách hàng" />

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-sm text-slate-500">Tổng khách hàng</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {totalGuests}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Users size={22} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-sm text-slate-500">Khách đang lưu trú</p>
            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {currentGuests}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <UserCheck size={22} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-sm text-slate-500">Khách quay lại</p>
            <p className="mt-2 text-2xl font-bold text-indigo-600">
              {returningGuests}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <Repeat size={22} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-sm text-slate-500">
              Tổng doanh thu đã thanh toán
            </p>
            <p className="mt-2 text-xl font-bold text-amber-600">
              {formatCurrency(totalRevenue)}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
            <BedDouble size={22} />
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative w-full max-w-md">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Tìm tên khách, số điện thoại, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <span className="ml-4 whitespace-nowrap text-sm text-slate-500">
          {filteredGuests.length} khách hàng
        </span>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Đang tải danh sách khách hàng...
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <p className="text-sm text-red-600">
            Không thể tải danh sách khách hàng.
          </p>
          <button
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Guest table */}
      {!isLoading && !isError && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <th className="p-4">Khách hàng</th>
                  <th className="p-4">Thông tin liên hệ</th>
                  <th className="p-4">Phòng hiện tại</th>
                  <th className="p-4">Số booking</th>
                  <th className="p-4">Tổng đã thanh toán</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredGuests.map((guest) => (
                  <tr key={guest.id} className="transition hover:bg-slate-50">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                          {guest.fullName
                            .split(" ")
                            .pop()
                            ?.charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-900">
                            {guest.fullName}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            ID: {guest.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="space-y-1 p-4">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Phone size={13} className="text-slate-400" />
                        {guest.phone || "Chưa cập nhật"}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Mail size={13} className="text-slate-400" />
                        {guest.email || "Chưa cập nhật"}
                      </div>
                    </td>

                    <td className="p-4">
                      {guest.currentRoom ? (
                        <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          Phòng {guest.currentRoom}
                        </span>
                      ) : (
                        <span className="text-slate-400">Không lưu trú</span>
                      )}
                    </td>

                    <td className="p-4 font-medium text-slate-700">
                      {guest.bookingCount}
                    </td>

                    <td className="p-4 font-semibold text-emerald-600">
                      {formatCurrency(guest.totalSpent)}
                    </td>
                  </tr>
                ))}

                {filteredGuests.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-slate-400">
                      Không tìm thấy khách hàng phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
