export type SeatChangeAction =
    | "hold"
    | "confirmed"
    | "cancelled"
    | "maintenance";

export type SeatChangePayload = {
    bookingId?: string;
    stationIds?: string[];
    startTime?: string;
    endTime?: string;
    action: SeatChangeAction;
    holdExpiresAt?: string | null;
};