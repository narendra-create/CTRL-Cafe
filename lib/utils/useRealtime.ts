"use client";
import { createClient } from "@/lib/supabase/client";
import { doTimeRangesOverlap, toIndiaDateTime } from "@/lib/utils/tools";
import type { SeatChangePayload } from "@/types/realtimeTypes";
import { useEffect, useRef } from "react";

type UseSeatRealtimeParams = {
    enabled: boolean; // true only on /book (not /book/snacks or /book/review)
    date: string;
    startTime: string;
    endTime: string;
    onRefreshNeeded: (startIso: string, endIso: string) => Promise<void>;
};

export function useSeatRealtime({
    date,
    enabled,
    endTime,
    onRefreshNeeded,
    startTime
}: UseSeatRealtimeParams) {
    const windowRef = useRef({ date, startTime, endTime });
    const refreshRef = useRef(onRefreshNeeded);

    useEffect(() => {
        windowRef.current = { date, startTime, endTime };
        refreshRef.current = onRefreshNeeded;
    }, [date, startTime, endTime, onRefreshNeeded]);

    useEffect(() => {
        if (!enabled) return;

        const supabase = createClient();
        let isCancelled = false;
        let channel: ReturnType<typeof supabase.channel> | null = null;
        let debounceTimer: ReturnType<typeof setTimeout> | null = null;
        const holdTimers = new Map<string, ReturnType<typeof setTimeout>>();

        const triggerRefresh = () => {
            const { date: d, endTime: et, startTime: st } = windowRef.current;
            if (!d || !st || !et) return;
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                void refreshRef.current(
                    toIndiaDateTime(d, st),
                    toIndiaDateTime(d, et)
                );
            }, 200);
        };

        const handleVisibility = () => {
            if (document.visibilityState === "visible") {
                triggerRefresh();
            }
        };

        async function connect() {
            try {
                //1. Checking if user is logged in before connecting with channel
                const { data } = await supabase.auth.getClaims();
                if (!data?.claims || isCancelled) return;

                //2. Attaching JWT for private channel
                await supabase.realtime.setAuth();
                if (isCancelled) return;

                //3. Subscribing the channel for updates
                channel = supabase.channel("ctrl-cafe-seats-live", {
                    config: { private: true }
                }).on("broadcast", { event: "seat_change" }, ({ payload }) => {
                    const event = payload as SeatChangePayload;
                    const { date: d, endTime: et, startTime: st } = windowRef.current;
                    if (!d || !st || !et) return;
                    const currentStartTime = toIndiaDateTime(d, st);
                    const currentEndTime = toIndiaDateTime(d, et);

                    const overlaps = event.action === "maintenance" ||
                        (
                            Boolean(event.startTime && event.endTime) &&
                            doTimeRangesOverlap(
                                event.startTime!,
                                event.endTime!,
                                currentStartTime,
                                currentEndTime
                            )

                        );
                    if (!overlaps) return;

                    if (event.bookingId && (event.action === "confirmed" || event.action === "cancelled")) {
                        const existing = holdTimers.get(event.bookingId);
                        if (existing) {
                            clearTimeout(existing);
                            holdTimers.delete(event.bookingId);
                        };
                        if (event.action === "confirmed" && existing) return;
                    };

                    if (event.action === "hold" && event.holdExpiresAt && event.bookingId) {
                        const delayMs = new Date(event.holdExpiresAt).getTime() - Date.now() + 1000;
                        if (delayMs > 0) {
                            const timer = setTimeout(() => {
                                holdTimers.delete(event.bookingId!);
                                triggerRefresh();
                            }, delayMs);
                            const bookingId = event.bookingId;
                            const prev = holdTimers.get(bookingId);
                            if (prev) clearTimeout(prev);
                            holdTimers.set(event.bookingId, timer);
                        };
                    };

                    triggerRefresh();
                }).subscribe();

                document.addEventListener("visibilitychange", handleVisibility);
            }
            catch (err) {
                console.error("[connect of useSeatRealTime]: ", err);
            }
        };
        void connect();

        return () => {
            isCancelled = true;
            document.removeEventListener("visibilitychange", handleVisibility);
            if (debounceTimer) clearTimeout(debounceTimer);
            holdTimers.forEach((t) => clearTimeout(t));
            holdTimers.clear();
            if (channel) {
                void supabase.removeChannel(channel);
            }
        }
    }, [enabled]);
}