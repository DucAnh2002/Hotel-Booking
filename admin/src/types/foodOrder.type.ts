export type OrderStatus =
  | "pending"
  | "cooking"
  | "delivering"
  | "completed"
  | "rejected";

export interface FoodOrderApi {
  _id: string | null;
  userId: string | null;
  orderCode?: string;
  roomNumber?: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  deliveryDate: string;
  deliveryTime: string;
  note?: string;
  status?: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FoodOrder {
  id: string;
  orderCode: string;
  roomNumber: string;
  time: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    price: number;
  }[];
  note?: string;
  totalPrice: number;
  status: OrderStatus;
}

// Món ăn lấy từ GET list-food
export interface Food {
  _id: string;
  name: string;
  description: string;
  price: number;
  image: string;
}

// Một món trong payload tạo đơn
export interface CreateFoodOrderItemInput {
  foodId: string;
  quantity: number;
}

//Payload tạo đơn từ nhân viên
export interface CreateStaffFoodOrderInput {
  customerName: string;
  roomNumber: string;
  items: CreateFoodOrderItemInput[];
  deliveryDate: string;
  deliveryTime: string;
  note?: string;
}

export interface StaffFoodOrderApi {
  _id: string;
  orderCode: string;
  customerName: string;
  roomNumber: string;
  createdBy: string;
  source: "staff";
  items: {
    foodId: string;
    name: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  totalPrice: number;
  deliveryDate: string;
  deliveryTime: string;
  note?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type FoodOrderApiResponse = FoodOrderApi | StaffFoodOrderApi;
