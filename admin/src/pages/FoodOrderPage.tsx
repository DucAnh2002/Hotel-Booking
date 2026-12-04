import React, { useState } from "react";
import { Header } from "../components/layout/Header";

import { useFoodOrders } from "../hooks/Food/useFoodOrders";
import { useUpdateFoodOrder } from "../hooks/Food/useFoodOrderMutations";
import { AddFoodOrderModal } from "../components/features/food/AddFoodOrderModal";
import AddFoodModal from "../components/features/food/AddFoodModal";
import type {
  FoodOrder,
  OrderStatus,
  FoodOrderApi,
  FoodOrderApiResponse,
} from "../types/foodOrder.type";
import {
  Clock,
  AlertCircle,
  ArrowRight,
  UtensilsCrossed,
  ChefHat,
  Truck,
  CheckCircle,
  Plus,
} from "lucide-react";

export const FoodOrderPage: React.FC = () => {
  const { data, isLoading, isError, refetch } = useFoodOrders();

  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isAddMenuItemOpen, setIsAddMenuItemOpen] = useState(false);
  const updateMutation = useUpdateFoodOrder();

  // Chuyển dữ liệu Backend sang
  const orders: FoodOrder[] = (data ?? []).map(
    (order: FoodOrderApiResponse): FoodOrder => {
      // Đơn hàng mới do nhân viên tạo: có items[]
      if ("items" in order) {
        return {
          id: order._id,
          orderCode: order.orderCode || `ORD-${order._id.slice(-3)}`,
          roomNumber: order.roomNumber || "Chưa xác định",
          time: order.deliveryTime,
          items: order.items.map((item) => ({
            id: item.foodId,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
          })),
          note: order.note,
          totalPrice: order.totalPrice,
          status: order.status ?? "pending",
        };
      }

      // Đơn hàng cũ: chỉ có một món
      return {
        id: order._id,
        orderCode: order.orderCode || `ORD-${order._id.slice(-3)}`,
        roomNumber: order.roomNumber || "Chưa xác định",
        time: order.deliveryTime,
        items: [
          {
            id: order._id,
            name: order.name,
            quantity: order.quantity ?? 1,
            price: order.price ?? 0,
          },
        ],
        note: order.note,
        totalPrice: (order.price ?? 0) * (order.quantity ?? 1),
        status: order.status ?? "pending",
      };
    },
  );

  const handleNextStatus = (orderId: string, currentStatus: OrderStatus) => {
    const statusMap: Record<OrderStatus, OrderStatus> = {
      pending: "cooking",
      cooking: "delivering",
      delivering: "completed",
      completed: "completed",
      rejected: "rejected",
    };

    const nextStatus = statusMap[currentStatus];

    if (nextStatus === currentStatus || updateMutation.isPending) {
      return;
    }

    updateMutation.mutate({
      orderId,
      status: nextStatus,
    });
  };
  const columns: {
    title: string;
    status: OrderStatus;
    icon: React.ElementType;
    color: string;
  }[] = [
    {
      title: "Mới Tiếp Nhận",
      status: "pending",
      icon: UtensilsCrossed,
      color: "text-sky-600",
    },
    {
      title: "Bếp Đang Chế Biến",
      status: "cooking",
      icon: ChefHat,
      color: "text-orange-600",
    },
    {
      title: "Đang Giao Đến Phòng",
      status: "delivering",
      icon: Truck,
      color: "text-indigo-600",
    },
    {
      title: "Đã Hoàn Thành",
      status: "completed",
      icon: CheckCircle,
      color: "text-emerald-600",
    },
  ];

  return (
    <div className="pl-64 pt-16 min-h-screen bg-slate-50 p-8">
      <Header
        title="Quản lý Đặt Món (F&B Orders)"
        actions={[
          {
            label: "Thêm đơn đặt mới.",
            variant: "add-order",
            onClick: () => setIsCreateOrderOpen(true),
          },
          {
            label: "Thêm món vào menu",
            variant: "add-menu-item",
            onClick: () => setIsAddMenuItemOpen(true),
          },
        ]}
      />

      {isLoading && (
        <div className="text-center py-10 text-slate-500">
          Đang tải danh sách đơn hàng...
        </div>
      )}

      {isError && (
        <div className="text-center py-10">
          <p className="text-red-500 mb-3">Không thể tải danh sách đơn hàng.</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Bảng Kanban 4 Cột */}
      {!isLoading && !isError && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
          {columns.map((col) => {
            const Icon = col.icon;
            const colOrders = orders.filter((o) => o.status === col.status);

            return (
              <div
                key={col.status}
                className="bg-slate-100/80 rounded-xl p-4 border border-slate-200"
              >
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <Icon size={18} className={col.color} />
                    <h3 className="font-bold text-slate-800 text-sm">
                      {col.title}
                    </h3>
                  </div>
                  <span className="bg-white border border-slate-200 text-slate-800 text-xs font-bold px-2 py-0.5 rounded-full shadow-sm">
                    {colOrders.length}
                  </span>
                </div>

                <div className="space-y-4">
                  {colOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow transition space-y-3"
                    >
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                        <div>
                          <span className="font-bold text-slate-900 text-base">
                            Phòng {order.roomNumber}
                          </span>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {order.orderCode}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                          <Clock size={12} className="text-slate-400" />
                          <span>{order.time}</span>
                        </div>
                      </div>

                      {/* Danh sách món */}
                      <div className="space-y-1.5">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex justify-between text-xs"
                          >
                            <span className="text-slate-700 font-medium">
                              <strong className="text-blue-600 mr-1.5">
                                {item.quantity}x
                              </strong>
                              {item.name}
                            </span>
                            <span className="text-slate-500 font-semibold">
                              {item.price.toLocaleString()}đ
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Ghi chú đặc biệt */}
                      {order.note && (
                        <div className="flex items-start gap-1.5 bg-amber-50 border border-amber-200 rounded-lg p-2 text-[11px] text-amber-800">
                          <AlertCircle
                            size={13}
                            className="shrink-0 text-amber-600 mt-0.5"
                          />
                          <span>{order.note}</span>
                        </div>
                      )}

                      {/* Chân thẻ: Tổng tiền + Nút chuyển bước */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">
                            Tổng thanh toán
                          </p>
                          <p className="text-xs font-bold text-emerald-600">
                            {order.totalPrice.toLocaleString()} VNĐ
                          </p>
                        </div>

                        {order.status !== "completed" && (
                          <button
                            disabled={updateMutation.isPending}
                            onClick={() =>
                              handleNextStatus(order.id, order.status)
                            }
                            className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow transition active:scale-95"
                          >
                            <span>
                              {updateMutation.isPending
                                ? "Đang cập nhật..."
                                : "Tiếp"}
                            </span>
                            <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {colOrders.length === 0 && (
                    <div className="text-center py-8 text-xs text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                      Không có đơn hàng
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <AddFoodOrderModal
        isOpen={isCreateOrderOpen}
        onClose={() => setIsCreateOrderOpen(false)}
      />
      <AddFoodModal
        isOpen={isAddMenuItemOpen}
        onClose={() => setIsAddMenuItemOpen(false)}
      />
    </div>
  );
};
