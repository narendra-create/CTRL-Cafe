import "server-only";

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

export async function broadCastSeatChange(payload: SeatChangePayload): Promise<void> {
    if (!payload.bookingId && (!payload.stationIds || payload.stationIds.length <= 0)) return;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!url || !secret) return;

    try {
        const res = await fetch(`${url.replace(/\/$/, "")}/realtime/v1/api/broadcast`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                apikey: secret
            },
            body: JSON.stringify({
                messages: [
                    {
                        topic: "ctrl-cafe-seats-live",
                        event: "seat_change",
                        payload,
                        private: true
                    }
                ]
            }),
            signal: AbortSignal.timeout(3000)
        });

        if (!res.ok) {
            console.error("[broadCastSeatChange failed]: ", res.status, await res.text())
        }
    }
    catch (err) {
        console.error("[broadCastSeatChange]: ", err);
    }
}