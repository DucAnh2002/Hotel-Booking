export interface BookingGuestApi {
  _id: string;
  userId?: string | null;

  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;

  roomId?:
    | {
        _id: string;
        roomType?: string;
      }
    | string;

  roomUnitId?:
    | {
        _id: string;
        roomNumber?: string;
        floor?: number;
      }
    | string
    | null;

  checkInDate: string;
  checkOutDate: string;
  guests: number;
  totalPrice: number;

  paymentStatus?: "pending" | "paid" | "failed";
  bookingStatus: "confirmed" | "checked_in" | "checked_out" | "cancelled";
}

export interface Guest {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  bookingCount: number;
  totalSpent: number;
  currentRoom?: string;
  lastBookingDate?: string;
}
