const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export const getImageUrl = (image?: string) => {
  if (!image) return "/placeholder.png";

  // Ảnh đã có URL đầy đủ
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  // Chuẩn hóa đường dẫn
  const imagePath = image.replace(/^\/+/, "");

  // Nếu backend trả về filename thì bổ sung thư mục upload
  if (!imagePath.includes("/")) {
    return `${BACKEND_URL}/upload/foods/${imagePath}`;
  }

  return `${BACKEND_URL}/${imagePath}`;
};
