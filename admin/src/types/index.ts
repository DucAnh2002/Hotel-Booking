export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface Room {
  _id: string;
  roomType: string;
  rating: number;
  price: number;
  address: string;
  category: string;
  image: string;
  createdAt?: string;
  updatedAt?: string;
}

export type RoomUnitStatus = "available" | "cleaning" | "maintenance";

export interface RoomSummary {
  _id: string;
  roomType: string;
  price: number;
  rating: number;
  image: string;
  address: string;
}

export interface RoomUnit {
  _id: string;
  roomId: string | RoomSummary;
  roomNumber: string;
  floor: number;
  status: RoomUnitStatus;
  notes?: string;
  isActive: boolean;
  allocationVersion?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type BookingStatus =
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "cancelled";

export interface Booking {
  _id: string;
  userId: string;

  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;

  roomId: string | RoomSummary;
  roomUnitId: string | RoomUnit | null;

  checkInDate: string;
  checkOutDate: string;
  guests: number;

  totalPrice: number;
  paymentMethod: string;
  bookingStatus: BookingStatus;
  createdAt?: string;
  updatedAt?: string;
}

export type RoomDisplayStatus =
  | "occupied"
  | "reserved"
  | "upcoming"
  | "vacant"
  | "cleaning"
  | "maintenance";

export interface RoomBookingView {
  id: string;
  roomNumber: string;
  roomType: string;
  status: RoomDisplayStatus;

  // Thông tin khách hàng
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;

  checkInDate?: string;
  checkOutDate?: string;
  nights?: number;
  notes?: string;
  bookingId?: string;
}
