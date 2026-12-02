import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { X, BedDouble, Loader2 } from "lucide-react";

import { apiClient } from "../../../api/axiosClient";
import {
  roomUnitApi,
  type CreateRoomUnitInput,
} from "../../../api/roomUnit.api";

interface RoomType {
  _id: string;
  roomType: string;
  price: number;
  rating: number;
  address: string;
  image: string;
  isActive?: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface RoomUnitCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

interface FormData {
  roomId: string;
  roomNumber: string;
  floor: string;
  notes: string;
}

const initialForm: FormData = {
  roomId: "",
  roomNumber: "",
  floor: "1",
  notes: "",
};

const fetchRoomTypes = async (): Promise<RoomType[]> => {
  const response = await apiClient.get<ApiResponse<RoomType[]>>(
    "/api/v1/rooms/list-room",
  );

  return response.data.data.filter((room) => room.isActive !== false);
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof AxiosError) {
    return (
      error.response?.data?.message ||
      "Không thể tạo phòng vật lý. Vui lòng thử lại."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Đã xảy ra lỗi. Vui lòng thử lại.";
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(price);

export default function RoomUnitCreateModal({
  isOpen,
  onClose,
  onCreated,
}: RoomUnitCreateModalProps) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormData>(initialForm);
  const [errorMessage, setErrorMessage] = useState("");

  const {
    data: roomTypes = [],
    isLoading: isLoadingRoomTypes,
    isError: isRoomTypesError,
    refetch: refetchRoomTypes,
  } = useQuery({
    queryKey: ["rooms"],
    queryFn: fetchRoomTypes,
    enabled: isOpen,
  });

  const selectedRoomType = roomTypes.find((room) => room._id === form.roomId);

  const createMutation = useMutation({
    mutationFn: (payload: CreateRoomUnitInput) => roomUnitApi.create(payload),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["room-units"],
      });

      setForm(initialForm);
      setErrorMessage("");

      onCreated?.();
      onClose();
    },

    onError: (error: unknown) => {
      setErrorMessage(getErrorMessage(error));
    },
  });

  useEffect(() => {
    if (isOpen) {
      setForm(initialForm);
      setErrorMessage("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: keyof FormData, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrorMessage("");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (!form.roomId) {
      setErrorMessage("Vui lòng chọn loại phòng.");
      return;
    }

    if (!form.roomNumber.trim()) {
      setErrorMessage("Vui lòng nhập số phòng.");
      return;
    }

    const floor = Number(form.floor);

    if (!Number.isInteger(floor) || floor < 1) {
      setErrorMessage("Tầng phải là số nguyên lớn hơn hoặc bằng 1.");
      return;
    }

    const payload: CreateRoomUnitInput = {
      roomId: form.roomId,
      roomNumber: form.roomNumber.trim().toUpperCase(),
      floor,
      notes: form.notes.trim(),
    };

    createMutation.mutate(payload);
  };

  const handleClose = () => {
    if (createMutation.isPending) return;

    setForm(initialForm);
    setErrorMessage("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-unit-modal-title"
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <BedDouble size={22} />
            </div>

            <div>
              <h2
                id="room-unit-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Thêm phòng vật lý
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Tạo phòng thực tế và liên kết với loại phòng có sẵn.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={createMutation.isPending}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Đóng modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-5 px-6 py-5">
            {/* Room type */}
            <div>
              <label
                htmlFor="roomType"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Loại phòng <span className="text-rose-500">*</span>
              </label>

              <select
                id="roomType"
                value={form.roomId}
                onChange={(event) => handleChange("roomId", event.target.value)}
                disabled={isLoadingRoomTypes || createMutation.isPending}
                required
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              >
                <option value="">
                  {isLoadingRoomTypes
                    ? "Đang tải loại phòng..."
                    : "Chọn loại phòng"}
                </option>

                {roomTypes.map((room) => (
                  <option key={room._id} value={room._id}>
                    {room.roomType}
                  </option>
                ))}
              </select>

              {isRoomTypesError && (
                <div className="mt-2 flex items-center justify-between text-sm text-rose-600">
                  <span>Không thể tải danh sách loại phòng.</span>

                  <button
                    type="button"
                    onClick={() => refetchRoomTypes()}
                    className="font-semibold underline"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {!isLoadingRoomTypes &&
                !isRoomTypesError &&
                roomTypes.length === 0 && (
                  <p className="mt-2 text-sm text-amber-600">
                    Chưa có loại phòng khả dụng. Hãy tạo loại phòng trước.
                  </p>
                )}
            </div>

            {/* Selected room type preview */}
            {selectedRoomType && (
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                <div>
                  <span className="text-xs font-medium text-slate-500">
                    Loại phòng đã chọn
                  </span>

                  <p className="mt-1 font-bold text-slate-800">
                    {selectedRoomType.roomType}
                  </p>
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-500">
                    Giá phòng
                  </span>

                  <p className="mt-1 font-bold text-blue-700">
                    {formatPrice(selectedRoomType.price)}
                    <span className="ml-1 text-xs font-normal text-slate-500">
                      / đêm
                    </span>
                  </p>
                </div>
              </div>
            )}

            {/* Room number and floor */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="roomNumber"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Số phòng <span className="text-rose-500">*</span>
                </label>

                <input
                  id="roomNumber"
                  type="text"
                  placeholder="Ví dụ: 101"
                  value={form.roomNumber}
                  onChange={(event) =>
                    handleChange("roomNumber", event.target.value)
                  }
                  disabled={createMutation.isPending}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="floor"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Tầng <span className="text-rose-500">*</span>
                </label>

                <input
                  id="floor"
                  type="number"
                  min="1"
                  step="1"
                  value={form.floor}
                  onChange={(event) =>
                    handleChange("floor", event.target.value)
                  }
                  disabled={createMutation.isPending}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label
                htmlFor="notes"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Ghi chú
              </label>

              <textarea
                id="notes"
                rows={3}
                placeholder="Ví dụ: Phòng gần thang máy..."
                value={form.notes}
                onChange={(event) => handleChange("notes", event.target.value)}
                disabled={createMutation.isPending}
                className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Error */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {errorMessage}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={createMutation.isPending}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Hủy
            </button>

            <button
              type="submit"
              disabled={
                createMutation.isPending ||
                isLoadingRoomTypes ||
                isRoomTypesError ||
                roomTypes.length === 0
              }
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createMutation.isPending && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {createMutation.isPending ? "Đang tạo..." : "Tạo phòng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
