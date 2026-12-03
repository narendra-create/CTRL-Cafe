"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  formatDateIntoShortReadableText,
  formatTimeIntoShortReadableText,
} from "@/lib/utils/tools";

export interface ActiveBookingHold {
  bookingId: string;
  holdExpiresAt: string | Date;
  status: string;
  startTime: string | Date;
  endTime: string | Date;
}

export interface RetryBookingCardProps {
  booking?: ActiveBookingHold | null;
  continueHref?: string;
}

const MOCK_HOLD_DURATION_SECONDS = 8 * 60 + 45;

const MOCK_ACTIVE_BOOKING: Omit<ActiveBookingHold, "holdExpiresAt"> = {
  bookingId: "ctrl-hold-9482a1",
  status: "hold",
  startTime: "2026-12-03T18:00:00+05:30",
  endTime: "2026-12-03T20:00:00+05:30",
};

function toEpochMs(value: string | Date): number {
  if (value instanceof Date) {
    return value.getTime();
  }

  const normalized = value
    .trim()
    .replace(" ", "T")
    .replace(/([+-]\d{2})$/, "$1:00");

  return Date.parse(normalized);
}

function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatBookingStatus(status: string): string {
  const normalized = status.trim().toLowerCase();
  if (normalized === "hold") return "On Hold";
  if (normalized === "pending") return "Pending";
  return status;
}

const RetryBookingCard = ({
  booking,
  continueHref = "#",
}: RetryBookingCardProps) => {
  const isMockMode = booking === undefined;
  const mockExpiresAtRef = useRef<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (booking === null) {
      return;
    }

    const updateTick = () => {
      const currentNow = Date.now();

      if (isMockMode && mockExpiresAtRef.current === null) {
        mockExpiresAtRef.current =
          currentNow + MOCK_HOLD_DURATION_SECONDS * 1000;
      }

      const expiresAtMs = isMockMode
        ? mockExpiresAtRef.current!
        : toEpochMs(booking.holdExpiresAt);

      if (!Number.isFinite(expiresAtMs)) {
        setRemainingSeconds(0);
        return;
      }

      const diff = Math.ceil((expiresAtMs - currentNow) / 1000);
      setRemainingSeconds(Math.max(0, diff));
    };

    const initialTimer = window.setTimeout(updateTick, 0);
    const intervalId = window.setInterval(updateTick, 1000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [booking, isMockMode]);

  if (booking === null) {
    return null;
  }

  if (remainingSeconds !== null && remainingSeconds <= 0) {
    return null;
  }

  const activeData = isMockMode ? MOCK_ACTIVE_BOOKING : booking;
  const formattedDate = formatDateIntoShortReadableText(activeData.startTime);
  const formattedStartTime = formatTimeIntoShortReadableText(
    activeData.startTime,
  );
  const formattedEndTime = formatTimeIntoShortReadableText(activeData.endTime);
  const statusLabel = formatBookingStatus(activeData.status);

  const displayCountdown =
    remainingSeconds !== null
      ? formatCountdown(remainingSeconds)
      : isMockMode
        ? formatCountdown(MOCK_HOLD_DURATION_SECONDS)
        : "--:--";

  const isUrgent = remainingSeconds !== null && remainingSeconds <= 60;

  return (
    <aside
      role="region"
      aria-label="Active booking notification"
      className="fixed bottom-3 left-3 right-3 z-40 flex items-center justify-between gap-3 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-zinc-950 shadow-lg md:bottom-4 md:right-4 md:left-auto md:w-9/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className="size-2 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400"
            aria-hidden="true"
          />
          <p className="truncate font-heading text-sm font-bold text-zinc-950 md:text-base dark:text-white">
            Finish booking
          </p>
          <span className="shrink-0 text-xs font-bold text-amber-700 dark:text-amber-300">
            · {statusLabel}
          </span>
        </div>

        <p className="mt-0.5 truncate text-xs font-semibold text-zinc-800 md:text-sm dark:text-zinc-100">
          {formattedDate} · {formattedStartTime} – {formattedEndTime}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <span
          className={
            isUrgent
              ? "rounded bg-red-600 px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums text-white md:text-sm"
              : "font-mono text-xs font-bold tabular-nums text-zinc-950 md:text-sm dark:text-amber-300"
          }
        >
          {displayCountdown} left
        </span>

        <Link
          href={continueHref}
          className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 font-heading text-sm font-bold text-accent-foreground transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-amber-300"
        >
          <span>Continue</span>
          <ArrowRight className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
};

export default RetryBookingCard;
