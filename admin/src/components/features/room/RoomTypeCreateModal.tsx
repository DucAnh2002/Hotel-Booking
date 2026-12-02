import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { ImagePlus, Loader2, X } from "lucide-react";

import { apiClient } from "../../../api/axiosClient";

interface RoomTypeCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

interface RoomTypeFormData {
  roomType: string;
  price: string;
  rating: string;
  address: string;
  image: File | null;
}

const initialForm: RoomTypeFormData = {
  roomType: "",
  price: "",
  rating: "5",
  address: "",
  image: null,
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof AxiosError) {
    return (
      error.response?.data?.message ||
      "Không thể tạo loại phòng. Vui lòng thử lại."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Đã xảy ra lỗi. Vui lòng thử lại.";
};

export default function RoomTypeCreateModal({
  isOpen,
  onClose,
  onCreated,
}: RoomTypeCreateModalProps) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState<RoomTypeFormData>(initialForm);

  const [errorMessage, setErrorMessage] = useState("");

  const [imagePreview, setImagePreview] = useState("");

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiClient.post("/api/v1/rooms/add", formData);

      return response.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["rooms"],
      });

      setForm(initialForm);
      setImagePreview("");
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
      setImagePreview("");
      setErrorMessage("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!form.image) {
      setImagePreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(form.image);

    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [form.image]);

  if (!isOpen) return null;

  const handleChange = (
    field: keyof RoomTypeFormData,
    value: string | File | null,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrorMessage("");
  };

  const handleClose = () => {
    if (createMutation.isPending) return;

    setForm(initialForm);
    setImagePreview("");
    setErrorMessage("");

    onClose();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    const roomType = form.roomType.trim();
    const price = Number(form.price);
    const rating = Number(form.rating);
    const address = form.address.trim();

    if (!roomType) {
      setErrorMessage("Vui lòng nhập tên loại phòng.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setErrorMessage("Giá phòng phải lớn hơn 0.");
      return;
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setErrorMessage("Đánh giá phải từ 1 đến 5.");
      return;
    }

    if (!address) {
      setErrorMessage("Vui lòng nhập địa chỉ.");
      return;
    }

    if (!form.image) {
      setErrorMessage("Vui lòng chọn hình ảnh loại phòng.");
      return;
    }

    const payload = new FormData();

    payload.append("roomType", roomType);
    payload.append("price", String(price));
    payload.append("rating", String(rating));
    payload.append("address", address);
    payload.append("category", "room");
    payload.append("image", form.image);

    createMutation.mutate(payload);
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
        aria-labelledby="room-type-modal-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2
              id="room-type-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              Thêm loại phòng
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Tạo hạng phòng mới để sử dụng khi thêm phòng vật lý.
            </p>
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
            {/* Room type name */}
            <div>
              <label
                htmlFor="newRoomType"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Tên loại phòng <span className="text-rose-500">*</span>
              </label>

              <input
                id="newRoomType"
                type="text"
                placeholder="Ví dụ: Deluxe Room"
                value={form.roomType}
                onChange={(event) =>
                  handleChange("roomType", event.target.value)
                }
                disabled={createMutation.isPending}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            {/* Price and rating */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="newRoomPrice"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Giá mỗi đêm (VND) <span className="text-rose-500">*</span>
                </label>

                <input
                  id="newRoomPrice"
                  type="number"
                  min="1"
                  placeholder="1500000"
                  value={form.price}
                  onChange={(event) =>
                    handleChange("price", event.target.value)
                  }
                  disabled={createMutation.isPending}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label
                  htmlFor="newRoomRating"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Đánh giá <span className="text-rose-500">*</span>
                </label>

                <select
                  id="newRoomRating"
                  value={form.rating}
                  onChange={(event) =>
                    handleChange("rating", event.target.value)
                  }
                  disabled={createMutation.isPending}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                >
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} sao
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Address */}
            <div>
              <label
                htmlFor="newRoomAddress"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Địa chỉ <span className="text-rose-500">*</span>
              </label>

              <input
                id="newRoomAddress"
                type="text"
                placeholder="Nhập địa chỉ khách sạn..."
                value={form.address}
                onChange={(event) =>
                  handleChange("address", event.target.value)
                }
                disabled={createMutation.isPending}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            {/* Image */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Hình ảnh loại phòng <span className="text-rose-500">*</span>
              </label>

              <label
                htmlFor="newRoomImage"
                className="flex min-h-36 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-violet-400 hover:bg-violet-50"
              >
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Room preview"
                    className="h-44 w-full object-cover"
                  />
                ) : (
                  <>
                    <ImagePlus size={30} className="mb-2 text-slate-400" />

                    <span className="text-sm font-semibold text-slate-600">
                      Chọn hình ảnh
                    </span>

                    <span className="mt-1 text-xs text-slate-400">
                      PNG, JPG hoặc WEBP
                    </span>
                  </>
                )}
              </label>

              <input
                id="newRoomImage"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={createMutation.isPending}
                onChange={(event) =>
                  handleChange("image", event.target.files?.[0] ?? null)
                }
              />

              {form.image && (
                <p className="mt-2 truncate text-xs text-slate-500">
                  {form.image.name}
                </p>
              )}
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
              disabled={createMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createMutation.isPending && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {createMutation.isPending ? "Đang tạo..." : "Tạo loại phòng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
