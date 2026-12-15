import { bookings } from "@/src/db/schema";
import type { AccountType } from "@/types/helperTypes";

export interface BookingDetailsSnack {
    name: string;
    qty: number;
    unitPrice: string;
}
export interface BookingDetailsData {
    id: string;
    status: typeof bookings.$inferSelect["bookingStatus"]; // "hold" | "pending" | "confirmed" | "cancelled" | "completed"
    startTime: Date;
    endTime: Date;
    totalAmount: string;
    playersCount: number;
    holdExpiresAt: Date | null;
    razorpayOrderId: string | null;
    deviceName: string;
    hourlyRate: string;
    foodItems: BookingDetailsSnack[];
    paidAmount: string;
}
export interface BookingDetailsResponse {
    success: boolean;
    message?: string;
    data?: BookingDetailsData;
};

/* Booking Page Types */
export type DeviceType = "CONSOLE" | "PC" | "ARCADE" | "VR";

export interface Arena {
    key: DeviceType;
    label: string;
    subLabel: string;
    eyebrow: string;
    description: string;
    tags: string[];
    price: number;
    totalUnits: number;
    maxPlayers: number;
}

/* device index → player count */
export interface DeviceSelection {
    [deviceIndex: number]: number;
}

/* all selections across arenas: arena key → DeviceSelection */
export type AllSelections = Partial<Record<DeviceType, DeviceSelection>>;

export interface StoredBookingDraft {
    version: 1;
    selectedArena: "CONSOLE" | "PC" | "ARCADE" | "VR";
    date: string;       // e.g. "2026-11-10"
    startTime: string;  // e.g. "14:00"
    endTime: string;    // e.g. "16:00"
    // Storing only station IDs and player counts
    selectedStations: Array<{
        stationId: string;
        players: number;
    }>;
    // Storing only food IDs and quantities
    selectedFoods: Array<{
        foodId: string;
        quantity: number;
    }>;
}

/* Bookings List & History Page Types */
export type BookingPageRole = AccountType;
export type BookingStatus = typeof bookings.$inferSelect["bookingStatus"];
export type BookingSource = typeof bookings.$inferSelect["bookingSource"];
export type BookingPaymentMethod = typeof bookings.$inferSelect["paymentMethod"];

export interface BookingListItem {
    id: string;
    startTime: Date | string;
    endTime: Date | string;
    bookingStatus?: BookingStatus;
    playersCount?: number;
    totalAmount?: string | number;
    discountAmount?: string | number | null;
    paidAmount?: string | number | null;
    bookingSource?: BookingSource;
    paymentMethod?: BookingPaymentMethod;
    bookedStations?: string[];
    deviceName?: string | null;
    stationsCount?: number;
    name?: string | null;
    customerName?: string | null;
    customerPhone?: string | null;
    guestName?: string | null;
    guestPhone?: string | null;
    createdAt?: Date | string;
}

export type getBookingHistoryAdminData = {
    bookingDetails: typeof bookings.$inferSelect;
    userDetails: {
        userName?: string | null;
        userPhone?: string | null;
    };
};

export type BookingListEntry = BookingListItem | getBookingHistoryAdminData;

export interface BookingListResponse {
    success: boolean;
    message?: string;
    data?: BookingListEntry[];
    nextPage?: number | string | null;
    hasNextPage?: boolean;
}

export interface ArchiveBookingResponse {
    success: boolean;
    message?: string;
}

export interface BookingPageProps {
    role: BookingPageRole;
    futureBookings?: BookingListEntry[];
    bookingHistory?: BookingListEntry[];
    onFetchBookingHistory?: (page: number) => Promise<BookingListResponse>;
    onFetchFutureBookings?: () => Promise<BookingListResponse>;
    onArchiveBooking?: (bookingId: string) => Promise<ArchiveBookingResponse>;
    bookHref?: string;
    ticketBaseHref?: string;
    dashboardHref?: string;
}