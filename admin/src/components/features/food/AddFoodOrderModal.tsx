import { useMemo, useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import {
  X,
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Loader2,
} from "lucide-react";

import { getImageUrl } from "../../../utils/image";
import { useFoods } from "../../../hooks/Food/useFoods";
import { useCreateStaffOrder } from "../../../hooks/Food/useCreateStaffOrder";
import type {
  Food,
  CreateStaffFoodOrderInput,
} from "../../../types/foodOrder.type";

interface AddFoodOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CartItem {
  food: Food;
  quantity: number;
}

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatCurrency = (value: number) => `${value.toLocaleString("vi-VN")}đ`;

export const AddFoodOrderModal: React.FC<AddFoodOrderModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { data: foods = [], isLoading, isError, refetch } = useFoods();
  const createOrderMutation = useCreateStaffOrder();

  const [customerName, setCustomerName] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(getLocalDate());
  const [deliveryTime, setDeliveryTime] = useState("");
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);

  const filteredFoods = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return foods;

    return foods.filter((food) => food.name.toLowerCase().includes(keyword));
  }, [foods, search]);

  const totalPrice = useMemo(
    () =>
      cart.reduce((total, item) => total + item.food.price * item.quantity, 0),
    [cart],
  );

  if (!isOpen) return null;

  const resetForm = () => {
    setCustomerName("");
    setRoomNumber("");
    setDeliveryDate(getLocalDate());
    setDeliveryTime("");
    setNote("");
    setSearch("");
    setCart([]);
  };

  const handleClose = () => {
    if (createOrderMutation.isPending) return;

    resetForm();
    onClose();
  };

  const handleAddFood = (food: Food) => {
    setCart((current) => {
      const existing = current.find((item) => item.food._id === food._id);

      if (existing) {
        return current.map((item) =>
          item.food._id === food._id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...current, { food, quantity: 1 }];
    });
  };

  const handleChangeQuantity = (foodId: string, amount: number) => {
    setCart((current) =>
      current
        .map((item) =>
          item.food._id === foodId
            ? { ...item, quantity: item.quantity + amount }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveFood = (foodId: string) => {
    setCart((current) => current.filter((item) => item.food._id !== foodId));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!customerName.trim()) {
      toast.warning("Vui lòng nhập tên khách hàng.");
      return;
    }

    if (!roomNumber.trim()) {
      toast.warning("Vui lòng nhập số phòng.");
      return;
    }

    if (cart.length === 0) {
      toast.warning("Vui lòng chọn ít nhất một món ăn.");
      return;
    }

    if (!deliveryDate || !deliveryTime) {
      toast.warning("Vui lòng chọn ngày và giờ giao món.");
      return;
    }

    const selectedDateTime = new Date(`${deliveryDate}T${deliveryTime}:00`);

    if (
      Number.isNaN(selectedDateTime.getTime()) ||
      selectedDateTime.getTime() < Date.now()
    ) {
      toast.warning("Thời gian giao món không hợp lệ.");
      return;
    }

    const payload: CreateStaffFoodOrderInput = {
      customerName: customerName.trim(),
      roomNumber: roomNumber.trim(),
      items: cart.map((item) => ({
        foodId: item.food._id,
        quantity: item.quantity,
      })),
      deliveryDate,
      deliveryTime,
      note: note.trim(),
    };

    try {
      await createOrderMutation.mutateAsync(payload);

      toast.success("Tạo đơn đặt món thành công!");
      resetForm();
      onClose();
    } catch (error) {
      console.error("Create staff food order error:", error);
      toast.error("Không thể tạo đơn đặt món. Vui lòng thử lại.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Tạo đơn đặt món mới
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Nhân viên tạo đơn hàng cho khách lưu trú
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={createOrderMutation.isPending}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-5">
            {/* Menu */}
            <section className="lg:col-span-3">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">
                  Danh sách món ăn
                </h3>
                <span className="text-xs text-slate-500">
                  {foods.length} món
                </span>
              </div>

              <div className="relative mb-4">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm kiếm món ăn..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {isLoading && (
                <div className="py-12 text-center text-sm text-slate-500">
                  Đang tải menu...
                </div>
              )}

              {isError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center">
                  <p className="mb-3 text-sm text-red-600">
                    Không thể tải danh sách món ăn.
                  </p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="text-sm font-semibold text-blue-600 hover:underline"
                  >
                    Thử tải lại
                  </button>
                </div>
              )}

              {!isLoading && !isError && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filteredFoods.map((food) => (
                    <div
                      key={food._id}
                      className="flex gap-3 rounded-xl border border-slate-200 p-3"
                    >
                      <img
                        src={getImageUrl(food.image)}
                        alt={food.name}
                        onError={(event) => {
                          event.currentTarget.src = "/placeholder.png";
                        }}
                        className="h-20 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
                      />

                      <div className="flex min-w-0 flex-1 flex-col">
                        <h4 className="line-clamp-2 text-sm font-semibold text-slate-800">
                          {food.name}
                        </h4>

                        <p className="mt-1 text-sm font-bold text-emerald-600">
                          {formatCurrency(food.price)}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleAddFood(food)}
                          className="mt-auto flex w-fit items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                        >
                          <Plus size={14} />
                          Thêm món
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredFoods.length === 0 && (
                    <p className="col-span-full py-10 text-center text-sm text-slate-400">
                      Không tìm thấy món ăn.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Order information and cart */}
            <section className="space-y-5 lg:col-span-2">
              <div>
                <h3 className="mb-3 font-semibold text-slate-800">
                  Thông tin khách hàng
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-600">
                      Tên khách hàng *
                    </label>
                    <input
                      value={customerName}
                      onChange={(event) => setCustomerName(event.target.value)}
                      placeholder="Nhập tên khách hàng"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-600">
                      Số phòng *
                    </label>
                    <input
                      value={roomNumber}
                      onChange={(event) => setRoomNumber(event.target.value)}
                      placeholder="Ví dụ: D102"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                  <ShoppingCart size={17} />
                  Giỏ hàng ({cart.length})
                </h3>

                <div className="max-h-52 space-y-3 overflow-y-auto rounded-xl border border-slate-200 p-3">
                  {cart.map((item) => (
                    <div
                      key={item.food._id}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-700">
                          {item.food.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatCurrency(item.food.price)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleChangeQuantity(item.food._id, -1)
                          }
                          className="rounded-md border border-slate-200 p-1 hover:bg-slate-100"
                        >
                          <Minus size={13} />
                        </button>

                        <span className="w-5 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleChangeQuantity(item.food._id, 1)}
                          className="rounded-md border border-slate-200 p-1 hover:bg-slate-100"
                        >
                          <Plus size={13} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveFood(item.food._id)}
                          className="ml-1 p-1 text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {cart.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-400">
                      Chưa có món ăn nào được chọn.
                    </p>
                  )}
                </div>

                <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
                  <span className="text-sm font-semibold text-slate-600">
                    Tổng thanh toán
                  </span>
                  <span className="text-lg font-bold text-emerald-600">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-semibold text-slate-800">
                  Thời gian giao món
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Ngày giao *
                    </label>
                    <input
                      type="date"
                      min={getLocalDate()}
                      value={deliveryDate}
                      onChange={(event) => setDeliveryDate(event.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Giờ giao *
                    </label>
                    <input
                      type="time"
                      value={deliveryTime}
                      onChange={(event) => setDeliveryTime(event.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-600">
                  Ghi chú
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Yêu cầu thêm của khách..."
                  className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={createOrderMutation.isPending}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Hủy
            </button>

            <button
              type="submit"
              disabled={createOrderMutation.isPending || cart.length === 0}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createOrderMutation.isPending && (
                <Loader2 size={16} className="animate-spin" />
              )}
              {createOrderMutation.isPending
                ? "Đang tạo đơn..."
                : "Xác nhận tạo đơn"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
