import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "react-toastify";
import { useAddFood } from "../../../hooks/Food/useAddFood";

interface AddFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AddFoodModal = ({ isOpen, onClose }: AddFoodModalProps) => {
  const addFoodMutation = useAddFood();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setPrice("");
    setImage(null);
  };

  const handleClose = () => {
    if (addFoodMutation.isPending) return;

    resetForm();
    onClose();
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file hình ảnh.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Kích thước ảnh không được vượt quá 5MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim()) {
      toast.warning("Vui lòng nhập tên món ăn.");
      return;
    }

    if (!price || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      toast.warning("Giá món ăn phải lớn hơn 0.");
      return;
    }

    if (!image) {
      toast.warning("Vui lòng chọn hình ảnh món ăn.");
      return;
    }

    const formData = new FormData();

    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("price", price);
    formData.append("image", image);

    try {
      await addFoodMutation.mutateAsync(formData);

      toast.success("Thêm món ăn thành công!");
      resetForm();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể thêm món ăn.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Thêm món mới vào menu
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Nhập thông tin món ăn bên dưới.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={addFoodMutation.isPending}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Tên món ăn <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Phở bò đặc biệt"
              className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Mô tả
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả về món ăn..."
              rows={3}
              className="w-full resize-none rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Giá bán (VNĐ) <span className="text-red-500">*</span>
            </label>

            <input
              type="number"
              min="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="85000"
              className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          {/* Image */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Hình ảnh món ăn <span className="text-red-500">*</span>
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-4 transition hover:border-blue-500">
              {preview ? (
                <img
                  src={preview}
                  alt="Preview món ăn"
                  className="h-40 w-full rounded-lg object-cover"
                />
              ) : (
                <>
                  <ImagePlus size={32} className="mb-2 text-gray-400" />
                  <span className="text-sm text-gray-600">
                    Chọn hình ảnh món ăn
                  </span>
                  <span className="mt-1 text-xs text-gray-400">
                    PNG, JPG, WEBP (tối đa 5MB)
                  </span>
                </>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>

            {image && (
              <p className="mt-2 text-xs text-gray-500">{image.name}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={addFoodMutation.isPending}
              className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              Hủy
            </button>

            <button
              type="submit"
              disabled={addFoodMutation.isPending}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {addFoodMutation.isPending ? "Đang thêm..." : "Thêm món ăn"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddFoodModal;
