export type AmenityCategory = "SPA" | "GYM" | "POOL" | "TRANSPORT" | "OTHER";

export type AmenityBookingStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed";

export interface Amenity {
  _id: string;
  name: string;
  category: AmenityCategory;
  price: number;
  description: string;
  capacityPerSlot: number;
  isAvailable: boolean;
}

export interface AmenityBooking {
  _id: string;
  bookingCode: string;
  guestName: string;
  roomNumber: string;
  amenityId: Amenity | string;
  serviceName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AmenityBookingStatus;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface AmenityAvailabilitySlot {
  time: string;
  booked: number;
  capacity: number;
  remaining: number;
  isFull: boolean;
}

export interface AmenityAvailability {
  amenityId: string;
  date: string;
  capacity: number;
  slots: AmenityAvailabilitySlot[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  count?: number;
  data: T;
}
