import { onGoingSessionsResponseObject } from "@/lib/controllers/bookingController";
import { offlineBookingInput } from "@/lib/validations/bookingValidation";
import { DeviceType } from "@/types/bookingTypes";
import { DeviceWithStations } from "@/types/deviceTypes";

/* Section: Walk-In Booking Types */
export type WalkInPaymentMethod = offlineBookingInput["paymentMethod"];

export type DeviceCategoryTab = DeviceWithStations["type"];

export interface WalkInSelectedStation {
  stationId: string;
  stationLabel: string;
  hourlyRate: number;
  maxPlayers: number;
  playersCount: number;
}

export interface WalkInSubmitResult {
  success: boolean;
  message?: string;
}

export interface CheckRedeemCodeResult {
  success: boolean;
  message?: string;
  currentPoints?: string | number;
}

export interface CheckSlotsResult {
  error?: string;
  data?: DeviceWithStations[];
}

/* Section: Admin Dashboard Data Types */
export interface UpcomingBookingItem {
  id: string;
  name: string;
  bookedStations: string[];
  startTime: string | Date;
  endTime: string | Date;
}

export interface AdminQuickLinkItem {
  id: "devices" | "snacks" | "games";
  title: string;
  description: string;
  href: string;
}

export type OngoingSessionItem = onGoingSessionsResponseObject;

export type OngoingSessionsMap = Partial<
  Record<DeviceType, onGoingSessionsResponseObject>
>;

/* Section: Component Props */
export interface AdminDashboardProps {
  upcomingBookings?: UpcomingBookingItem[];
  devices?: DeviceWithStations[];
  scanHref?: string;
  quickLinks?: AdminQuickLinkItem[];
  ongoingSessions?: OngoingSessionsMap | null;
  onCreateWalkInBooking?: (
    input: offlineBookingInput,
  ) => Promise<WalkInSubmitResult>;
  onOfflineBooking?: (
    input: offlineBookingInput,
  ) => Promise<WalkInSubmitResult>;
  onCheckRedeemCode?: (code: string) => Promise<CheckRedeemCodeResult>;
  onCheckSlots?: (
    startTime: string | Date,
    endTime?: string | Date,
  ) => Promise<CheckSlotsResult>;
}

/* Section: User Dashboard Data Types */
export interface UserDashboardBookingItem {
  id: string;
  startTime: string | Date;
  endTime: string | Date;
  playersCount: number;
  bookingStatus?: "hold" | "pending" | "confirmed" | "cancelled" | "completed";
  bookedStations: string[];
}

/* Section: User Dashboard Props */
export interface UserDashboardProps {
  fullName?: string | null;
  rewardPoints?: number;
  goalPoints?: number;
  currentSession?: UserDashboardBookingItem | null;
  upcomingBookings?: UserDashboardBookingItem[];
  totalUpcomingCount?: number;
  totalSessionsCount?: number;
  totalHoursPlayed?: number;
  bookHref?: string;
  rewardsHref?: string;
  allBookingsHref?: string;
  historyHref?: string;
  ticketBaseHref?: string;
}
