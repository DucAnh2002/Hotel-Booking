import type { RevenueItem } from "../components/features/dashboard/RevenueChart";

export interface DashboardOverview {
  period: "7d" | "30d" | "month";

  summary: {
    revenue: number;
    bookingCount: number;
    foodOrderCount: number;
    amenityBookingCount: number | null;
  };

  roomStatus: {
    occupied: number;
    cleaning: number;
    maintenance: number;
    available: number;
  };

  revenueChart: RevenueItem[];
  recentBookings: Array<{
    _id: string;
    guestName: string;
    totalPrice: number;
    paymentStatus: string;
    bookingStatus: string;
    roomId?: { roomType: string };
    roomUnitId?: { roomNumber: string };
    createdAt: string;
  }>;

  recentFoodOrders: Array<{
    _id: string;
    orderCode?: string;
    customerName: string;
    roomNumber: string;
    totalPrice: number;
    status: string;
    createdAt: string;
  }>;

  upcomingAmenities: unknown[];
}
