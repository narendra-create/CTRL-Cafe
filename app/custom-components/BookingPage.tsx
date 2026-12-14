"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Archive,
  ArrowRight,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Gamepad2,
  History,
  Hourglass,
  Loader2,
  Phone,
  Plus,
  RotateCw,
  Ticket,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "@/components/ui/toast";
import {
  calculateDuration,
  formatDateIntoShortReadableText,
  formatMoneydash,
  formatTimeIntoShortReadableText,
} from "@/lib/utils/tools";
import type {
  BookingListItem,
  BookingPageProps,
  BookingPageRole,
  BookingPaymentMethod,
  BookingStatus,
} from "@/types/bookingTypes";

/* Section: Types */
type ActiveTab = "upcoming" | "history";

/* Section: Helpers */
function normalizeDateValue(value: Date | string): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const normalized = value
    .trim()
    .replace(" ", "T")
    .replace(/([+-]\d{2})$/, "$1:00");
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function safeFormatDate(value: Date | string): string {
  try {
    return formatDateIntoShortReadableText(value);
  } catch {
    return String(value);
  }
}

function safeFormatTime(value: Date | string): string {
  try {
    return formatTimeIntoShortReadableText(value);
  } catch {
    return String(value);
  }
}

function safeFormatDuration(
  start: Date | string,
  end: Date | string,
): string | null {
  const hours = calculateDuration(start, end);
  if (hours === null || hours <= 0) return null;
  if (hours < 1) {
    const mins = Math.round(hours * 60);
    return `${mins} min`;
  }
  const unit = hours === 1 ? "hr" : "hrs";
  return `${hours} ${unit}`;
}

function formatMoneyAmount(value: string | number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);
  if (Number.isInteger(num)) {
    return formatMoneydash(num);
  }
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

function getBookingPayable(booking: BookingListItem): {
  finalAmount: number | null;
  originalAmount: number | null;
  hasDiscount: boolean;
} {
  const total =
    booking.totalAmount !== undefined && booking.totalAmount !== null
      ? Number(booking.totalAmount)
      : null;
  const discount =
    booking.discountAmount !== undefined && booking.discountAmount !== null
      ? Number(booking.discountAmount)
      : 0;
  const paid =
    booking.paidAmount !== undefined && booking.paidAmount !== null
      ? Number(booking.paidAmount)
      : null;

  const computedAfterDiscount =
    total !== null && Number.isFinite(total)
      ? Math.max(0, total - (Number.isFinite(discount) ? discount : 0))
      : null;

  const finalAmount =
    paid !== null && Number.isFinite(paid) ? paid : computedAfterDiscount;

  const originalAmount =
    total !== null && Number.isFinite(total) ? total : null;

  const hasDiscount =
    originalAmount !== null &&
    finalAmount !== null &&
    originalAmount > finalAmount;

  return { finalAmount, originalAmount, hasDiscount };
}

function getCustomerName(booking: BookingListItem): string {
  const candidate =
    booking.customerName?.trim() ||
    booking.name?.trim() ||
    booking.guestName?.trim();
  return candidate || "Guest Player";
}

function getCustomerPhone(booking: BookingListItem): string | null {
  const candidate =
    booking.customerPhone?.trim() || booking.guestPhone?.trim();
  return candidate || null;
}

function getStationList(booking: BookingListItem): string[] {
  if (Array.isArray(booking.bookedStations) && booking.bookedStations.length > 0) {
    return booking.bookedStations;
  }
  if (booking.deviceName && booking.deviceName.trim()) {
    return [booking.deviceName.trim()];
  }
  return [];
}

function getPaymentMethodLabel(method?: BookingPaymentMethod): string | null {
  if (!method) return null;
  if (method === "razorpay") return "Online Pay";
  if (method === "counter_upi") return "Counter UPI";
  if (method === "cash") return "Cash";
  if (method === "coupon_code") return "Coupon";
  return null;
}

function getIstDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getTimingTag(
  start: Date | string,
  end: Date | string,
  nowMs: number | null,
  status?: BookingStatus,
): "live" | "today" | null {
  if (nowMs === null) return null;
  if (status === "cancelled" || status === "completed") return null;

  const startDate = normalizeDateValue(start);
  const endDate = normalizeDateValue(end);
  if (!startDate || !endDate) return null;

  if (nowMs >= startDate.getTime() && nowMs <= endDate.getTime()) {
    return "live";
  }

  const todayKey = getIstDateKey(new Date(nowMs));
  if (getIstDateKey(startDate) === todayKey && endDate.getTime() >= nowMs) {
    return "today";
  }

  return null;
}

function getStatusMeta(status?: BookingStatus): {
  label: string;
  badgeClass: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
} {
  if (status === "confirmed") {
    return {
      label: "Confirmed",
      badgeClass:
        "border-emerald-800 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-600 dark:text-white",
      Icon: CheckCircle2,
    };
  }
  if (status === "completed") {
    return {
      label: "Completed",
      badgeClass:
        "border-zinc-900 bg-zinc-800 text-white dark:border-zinc-200 dark:bg-zinc-200 dark:text-zinc-950",
      Icon: CheckCheck,
    };
  }
  if (status === "cancelled") {
    return {
      label: "Cancelled",
      badgeClass:
        "border-red-800 bg-red-700 text-white dark:border-red-500 dark:bg-red-600 dark:text-white",
      Icon: XCircle,
    };
  }
  if (status === "hold") {
    return {
      label: "On Hold",
      badgeClass:
        "border-amber-800 bg-amber-600 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950",
      Icon: Hourglass,
    };
  }
  return {
    label: "Pending",
    badgeClass:
      "border-accent-foreground bg-accent text-accent-foreground",
    Icon: Clock,
  };
}

/* Section: Sub-components */
function StatusBadge({ status }: { status?: BookingStatus }) {
  const { label, badgeClass, Icon } = getStatusMeta(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-extrabold tracking-wide uppercase whitespace-nowrap ${badgeClass}`}
    >
      <Icon className="size-3.5 sm:size-4 shrink-0" aria-hidden={true} />
      <span>{label}</span>
    </span>
  );
}

function getRowGridClass(role: BookingPageRole): string {
  return role === "admin"
    ? "lg:grid-cols-[1.35fr_1.3fr_1.25fr_0.95fr_0.8fr]"
    : "lg:grid-cols-[1.35fr_1.45fr_0.95fr_0.8fr_auto]";
}

function BookingRowSkeleton({ role }: { role: BookingPageRole }) {
  return (
    <div
      aria-hidden="true"
      className={`p-5 sm:p-6 grid grid-cols-1 gap-4 items-center ${getRowGridClass(role)}`}
    >
      {role === "admin" && (
        <div className="space-y-2">
          <div className="h-5 w-36 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
          <div className="h-4 w-28 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
        </div>
      )}
      <div className="space-y-2">
        <div className="h-5 w-40 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
        <div className="h-4 w-32 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
      </div>
      <div className="space-y-2">
        <div className="h-6 w-44 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
        <div className="h-4 w-24 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
      </div>
      <div>
        <div className="h-7 w-28 rounded-full bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
      </div>
      <div>
        <div className="h-6 w-16 rounded-md bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
      </div>
      {role === "user" && (
        <div className="flex items-center gap-2.5 lg:justify-end">
          <div className="h-11 w-28 rounded-xl bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
          <div className="h-11 w-24 rounded-xl bg-paper-track dark:bg-zinc-800 motion-safe:animate-pulse" />
        </div>
      )}
    </div>
  );
}

function EmptyBookingsState({
  role,
  activeTab,
  bookHref,
}: {
  role: BookingPageRole;
  activeTab: ActiveTab;
  bookHref: string;
}) {
  const isHistory = activeTab === "history";

  const title = isHistory
    ? "No past bookings found"
    : role === "admin"
      ? "No upcoming bookings in the next 30 days"
      : "No current or upcoming bookings";

  const description = isHistory
    ? role === "admin"
      ? "Completed or past sessions from customers and walk-ins will appear here."
      : "Once you complete a session at CTRL Cafe, it will show up here."
    : role === "admin"
      ? "New online reservations and walk-in bookings for the next 30 days will appear here."
      : "Ready to play? Book a PC, Console, Arcade, or VR setup in seconds.";

  return (
    <div className="px-6 py-14 sm:py-16 flex flex-col items-center text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border-2 border-paper-line bg-paper-track text-paper-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
        {isHistory ? (
          <History className="size-7" aria-hidden="true" />
        ) : (
          <Calendar className="size-7" aria-hidden="true" />
        )}
      </div>

      <h3 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-paper-foreground dark:text-zinc-100">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-base font-medium text-[#3d372c] dark:text-zinc-200">
        {description}
      </p>

      {role === "user" && !isHistory && (
        <Link
          href={bookHref}
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-accent-foreground bg-accent px-5 py-2.5 font-heading text-base font-extrabold text-accent-foreground transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Plus className="size-5" aria-hidden="true" />
          <span>Book a seat</span>
        </Link>
      )}
    </div>
  );
}

function BookingRow({
  booking,
  role,
  nowMs,
  ticketBaseHref,
  isArmedArchive,
  isArchiving,
  onArmArchive,
  onCancelArmArchive,
  onConfirmArchive,
}: {
  booking: BookingListItem;
  role: BookingPageRole;
  nowMs: number | null;
  ticketBaseHref: string;
  isArmedArchive: boolean;
  isArchiving: boolean;
  onArmArchive: (bookingId: string) => void;
  onCancelArmArchive: () => void;
  onConfirmArchive: (bookingId: string) => void;
}) {
  const formattedDate = safeFormatDate(booking.startTime);
  const startStr = safeFormatTime(booking.startTime);
  const endStr = safeFormatTime(booking.endTime);
  const durationLabel = safeFormatDuration(booking.startTime, booking.endTime);
  const timingTag = getTimingTag(
    booking.startTime,
    booking.endTime,
    nowMs,
    booking.bookingStatus,
  );

  const stations = getStationList(booking);
  const stationsCount = booking.stationsCount ?? (stations.length || 1);
  const playersCount = booking.playersCount ?? 1;
  const paymentLabel = getPaymentMethodLabel(booking.paymentMethod);
  const { finalAmount, originalAmount, hasDiscount } =
    getBookingPayable(booking);

  const customerName = getCustomerName(booking);
  const customerPhone = getCustomerPhone(booking);
  const shortRef = booking.id.slice(0, 8).toUpperCase();

  const archiveActionNode = (
    <div className="flex items-center gap-2">
      {isArmedArchive ? (
        <>
          <button
            type="button"
            disabled={isArchiving}
            onClick={() => onConfirmArchive(booking.id)}
            aria-label={`Confirm archiving booking ${shortRef}`}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-red-800 bg-red-700 px-3.5 py-2 font-heading text-sm sm:text-base font-extrabold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isArchiving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            <span>{isArchiving ? "Archiving..." : "Confirm"}</span>
          </button>
          <button
            type="button"
            disabled={isArchiving}
            onClick={onCancelArmArchive}
            aria-label={`Cancel archiving booking ${shortRef}`}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-paper-line bg-paper-track px-2.5 py-2 text-paper-foreground transition-colors hover:border-paper-foreground dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={isArchiving}
          onClick={() => onArmArchive(booking.id)}
          aria-label={`Archive booking ${shortRef}`}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-paper-line bg-paper px-3.5 py-2 font-heading text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-red-500 dark:hover:bg-red-600 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Archive className="size-4 shrink-0" aria-hidden="true" />
          <span>Archive</span>
        </button>
      )}
    </div>
  );

  return (
    <li
      className={`p-5 sm:p-6 grid grid-cols-1 gap-4 items-center transition-colors hover:bg-paper-track dark:hover:bg-zinc-800 ${getRowGridClass(role)}`}
    >
      {/* Admin Column 1: Customer Name & Phone */}
      {role === "admin" && (
        <div className="flex items-start justify-between gap-3 lg:block min-w-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-heading text-lg sm:text-xl font-extrabold tracking-tight text-paper-foreground dark:text-zinc-100 truncate">
                {customerName}
              </p>
              {booking.bookingSource && (
                <span className="inline-flex items-center rounded-md border border-paper-line bg-paper-track px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-paper-foreground dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200">
                  {booking.bookingSource === "offline" ? "Walk-in" : "Online"}
                </span>
              )}
            </div>

            {customerPhone ? (
              <a
                href={`tel:${customerPhone}`}
                className="mt-1 inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#3d372c] underline-offset-4 hover:underline dark:text-zinc-200 tabular-nums"
              >
                <Phone className="size-4 shrink-0 text-amber-700 dark:text-accent" aria-hidden="true" />
                <span>{customerPhone}</span>
              </a>
            ) : (
              <p className="mt-1 font-mono text-sm font-semibold text-[#3d372c] dark:text-zinc-300">
                Ref #{shortRef}
              </p>
            )}
          </div>

          <div className="lg:hidden shrink-0">
            <StatusBadge status={booking.bookingStatus} />
          </div>
        </div>
      )}

      {/* Date & Time Column */}
      <div className="flex items-start justify-between gap-3 lg:block min-w-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading text-lg sm:text-xl font-extrabold tracking-tight text-paper-foreground dark:text-zinc-100">
              {formattedDate}
            </p>
            {timingTag === "live" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-800 bg-red-700 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-white dark:border-red-500 dark:bg-red-600">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-white motion-safe:animate-pulse"
                />
                Live now
              </span>
            )}
            {timingTag === "today" && (
              <span className="inline-flex items-center rounded-full border border-accent-foreground bg-accent px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide text-accent-foreground">
                Today
              </span>
            )}
          </div>

          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm sm:text-base font-bold text-[#3d372c] dark:text-zinc-200 tabular-nums">
            <span>
              {startStr} – {endStr}
            </span>
            {durationLabel && (
              <span className="font-semibold text-[#3d372c] dark:text-zinc-300">
                ({durationLabel})
              </span>
            )}
          </p>
        </div>

        {role === "user" && (
          <div className="lg:hidden shrink-0">
            <StatusBadge status={booking.bookingStatus} />
          </div>
        )}
      </div>

      {/* Stations & Players Column */}
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {stations.length > 0 ? (
            stations.map((station, idx) => (
              <span
                key={`${station}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-paper-line bg-paper-track px-2.5 py-1 text-sm font-bold text-paper-foreground dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <Gamepad2
                  className="size-4 shrink-0 text-amber-700 dark:text-accent"
                  aria-hidden="true"
                />
                <span>{station}</span>
              </span>
            ))
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-paper-line bg-paper-track px-2.5 py-1 text-sm font-bold text-paper-foreground dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100">
              <Gamepad2
                className="size-4 shrink-0 text-amber-700 dark:text-accent"
                aria-hidden="true"
              />
              <span>
                {stationsCount} {stationsCount === 1 ? "Station" : "Stations"}
              </span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:text-base font-semibold text-[#3d372c] dark:text-zinc-200">
          {booking.playersCount !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <Users
                className="size-4 shrink-0 text-amber-700 dark:text-accent"
                aria-hidden="true"
              />
              <span>
                {playersCount} {playersCount === 1 ? "Player" : "Players"}
              </span>
            </span>
          )}
          <span className="font-mono text-sm font-semibold text-[#3d372c] dark:text-zinc-300">
            #{shortRef}
          </span>
        </div>
      </div>

      {/* Desktop Status & Payment Column */}
      <div className="hidden lg:flex lg:flex-col lg:items-start gap-1.5">
        <StatusBadge status={booking.bookingStatus} />
        {paymentLabel && (
          <span className="text-sm font-semibold text-[#3d372c] dark:text-zinc-200">
            {paymentLabel}
          </span>
        )}
      </div>

      {/* Amount Column */}
      <div className="flex items-baseline justify-between gap-2 lg:block">
        <span className="text-sm font-bold uppercase tracking-wide text-[#3d372c] dark:text-zinc-300 lg:hidden">
          Total
        </span>
        <div className="flex flex-wrap items-baseline gap-x-2">
          {finalAmount !== null ? (
            <>
              {hasDiscount && originalAmount !== null && (
                <del className="text-sm sm:text-base font-bold text-[#3d372c] dark:text-zinc-300 tabular-nums">
                  ₹{formatMoneyAmount(originalAmount)}
                </del>
              )}
              <span className="font-heading text-xl sm:text-2xl font-extrabold text-paper-foreground dark:text-zinc-100 tabular-nums">
                {finalAmount === 0 ? "Free" : `₹${formatMoneyAmount(finalAmount)}`}
              </span>
            </>
          ) : (
            <span className="font-heading text-lg font-bold text-[#3d372c] dark:text-zinc-300">
              —
            </span>
          )}
          {paymentLabel && (
            <span className="text-sm font-semibold text-[#3d372c] dark:text-zinc-300 lg:hidden">
              · {paymentLabel}
            </span>
          )}
        </div>
      </div>

      {/* Actions Column (users only) */}
      {role === "user" && (
        <div className="pt-3 border-t border-paper-line dark:border-zinc-700 flex flex-wrap items-center justify-between gap-3 lg:pt-0 lg:border-t-0 lg:justify-end">
          <Link
            href={`${ticketBaseHref}/${booking.id}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-paper-foreground bg-paper-foreground px-4 py-2 font-heading text-sm sm:text-base font-extrabold text-paper transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Ticket className="size-4 shrink-0" aria-hidden="true" />
            <span>View Ticket</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>

          {archiveActionNode}
        </div>
      )}
    </li>
  );
}

/* Section: Main Component */
export default function BookingPage({
  role,
  futureBookings = [],
  bookingHistory,
  onFetchBookingHistory,
  onFetchFutureBookings,
  onArchiveBooking,
  bookHref = "/book",
  ticketBaseHref = "/Bookings/Ticket",
  dashboardHref = "/Dashboard",
}: BookingPageProps) {
  const isAdmin = role === "admin";
  const upcomingTabId = useId();
  const historyTabId = useId();
  const upcomingTabRef = useRef<HTMLButtonElement>(null);
  const historyTabRef = useRef<HTMLButtonElement>(null);
  const armTimerRef = useRef<number | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("upcoming");
  const [futureRows, setFutureRows] =
    useState<BookingListItem[]>(futureBookings);
  const [prevFutureProp, setPrevFutureProp] =
    useState<BookingListItem[]>(futureBookings);

  if (futureBookings !== prevFutureProp) {
    setPrevFutureProp(futureBookings);
    setFutureRows(futureBookings);
  }

  const initialHasHistory =
    !onFetchBookingHistory ||
    (Array.isArray(bookingHistory) && bookingHistory.length > 0);

  const [historyRows, setHistoryRows] = useState<BookingListItem[]>(
    bookingHistory ?? [],
  );
  const [prevHistoryProp, setPrevHistoryProp] = useState<
    BookingListItem[] | undefined
  >(bookingHistory);
  const [hasLoadedHistory, setHasLoadedHistory] =
    useState<boolean>(initialHasHistory);

  if (bookingHistory !== prevHistoryProp) {
    setPrevHistoryProp(bookingHistory);
    setHistoryRows(bookingHistory ?? []);
    if (Array.isArray(bookingHistory) && bookingHistory.length > 0) {
      setHasLoadedHistory(true);
    }
  }
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isRefreshingFuture, setIsRefreshingFuture] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [armedArchiveId, setArmedArchiveId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [liveStatusMessage, setLiveStatusMessage] = useState("");

  useEffect(() => {
    const initialTick = window.setTimeout(() => {
      setNowMs(Date.now());
    }, 0);
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60000);

    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(interval);
      if (armTimerRef.current) {
        window.clearTimeout(armTimerRef.current);
      }
    };
  }, []);

  function clearArmedArchive() {
    setArmedArchiveId(null);
    if (armTimerRef.current) {
      window.clearTimeout(armTimerRef.current);
      armTimerRef.current = null;
    }
  }

  function handleArmArchive(bookingId: string) {
    if (isAdmin) return;
    setArmedArchiveId(bookingId);
    if (armTimerRef.current) {
      window.clearTimeout(armTimerRef.current);
    }
    armTimerRef.current = window.setTimeout(() => {
      setArmedArchiveId((current) =>
        current === bookingId ? null : current,
      );
    }, 4000);
  }

  async function loadBookingHistory(forceReload = false) {
    if (!onFetchBookingHistory || isLoadingHistory) return;
    if (hasLoadedHistory && !forceReload) return;

    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const result = await onFetchBookingHistory();
      if (!result.success) {
        const message = result.message || "Could not load past bookings.";
        setHistoryError(message);
        toast.add({
          type: "error",
          title: "Failed to load history",
          description: message,
        });
        return;
      }

      const loaded = result.data ?? [];
      setHistoryRows(loaded);
      setHasLoadedHistory(true);
      setLiveStatusMessage(
        `Loaded ${loaded.length} past ${loaded.length === 1 ? "booking" : "bookings"}.`,
      );
    } catch {
      const message = "Something went wrong while loading past bookings.";
      setHistoryError(message);
      toast.add({
        type: "error",
        title: "Server error",
        description: message,
      });
    } finally {
      setIsLoadingHistory(false);
    }
  }

  async function handleRefreshFuture() {
    if (!onFetchFutureBookings || isRefreshingFuture) return;
    setIsRefreshingFuture(true);
    try {
      const result = await onFetchFutureBookings();
      if (!result.success) {
        toast.add({
          type: "error",
          title: "Refresh failed",
          description: result.message || "Could not refresh bookings.",
        });
        return;
      }
      const nextRows = result.data ?? [];
      setFutureRows(nextRows);
      setLiveStatusMessage(
        `Updated list with ${nextRows.length} ${nextRows.length === 1 ? "booking" : "bookings"}.`,
      );
    } catch {
      toast.add({
        type: "error",
        title: "Refresh failed",
        description: "Something went wrong while refreshing bookings.",
      });
    } finally {
      setIsRefreshingFuture(false);
    }
  }

  function handleSelectTab(nextTab: ActiveTab) {
    clearArmedArchive();
    setActiveTab(nextTab);
    if (nextTab === "history" && !hasLoadedHistory && onFetchBookingHistory) {
      void loadBookingHistory(false);
    }
  }

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentTab: ActiveTab,
  ) {
    if (
      event.key !== "ArrowRight" &&
      event.key !== "ArrowLeft" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    event.preventDefault();
    if (event.key === "Home") {
      upcomingTabRef.current?.focus();
      return;
    }
    if (event.key === "End") {
      historyTabRef.current?.focus();
      return;
    }
    const targetRef =
      currentTab === "upcoming" ? historyTabRef : upcomingTabRef;
    targetRef.current?.focus();
  }

  async function handleConfirmArchive(bookingId: string) {
    clearArmedArchive();
    if (isAdmin) return;
    if (!onArchiveBooking) {
      toast.add({
        type: "info",
        title: "Archive action not wired",
        description: "Pass an onArchiveBooking prop to archive bookings.",
      });
      return;
    }

    setArchivingId(bookingId);
    try {
      const result = await onArchiveBooking(bookingId);
      if (!result.success) {
        toast.add({
          type: "error",
          title: "Could not archive booking",
          description: result.message || "Please try again.",
        });
        return;
      }

      setFutureRows((prev) => prev.filter((item) => item.id !== bookingId));
      setHistoryRows((prev) => prev.filter((item) => item.id !== bookingId));
      setLiveStatusMessage("Booking archived.");
      toast.add({
        type: "success",
        title: "Booking archived",
        description: "The booking has been archived.",
      });
    } catch {
      toast.add({
        type: "error",
        title: "Archive failed",
        description: "Something went wrong while archiving this booking.",
      });
    } finally {
      setArchivingId(null);
    }
  }

  const upcomingTabLabel = isAdmin ? "Upcoming (30 Days)" : "Current Bookings";
  const historyTabLabel = "Past Bookings";
  const displayedRows = activeTab === "upcoming" ? futureRows : historyRows;
  const activeTabId = activeTab === "upcoming" ? upcomingTabId : historyTabId;

  return (
    <main className="min-h-dvh bg-background text-foreground pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Section: Page Header */}
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-paper-line bg-paper px-3.5 py-1 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-paper-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-accent"
              />
              <span>{isAdmin ? "Admin Desk" : "Your Lounge Activity"}</span>
            </p>
            <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-none text-foreground">
              {isAdmin ? "Cafe Bookings" : "Bookings"}
            </h1>
            <p className="mt-2.5 max-w-2xl text-base sm:text-lg font-medium text-[#3d372c] dark:text-zinc-200">
              {isAdmin
                ? "Review scheduled bookings for the next 30 days or inspect past customer sessions."
                : "View your active and upcoming sessions, or check your past bookings anytime."}
            </p>
          </div>

          <div className="shrink-0">
            {isAdmin ? (
              <Link
                href={dashboardHref}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-paper-line bg-paper px-5 py-2.5 font-heading text-base font-extrabold text-paper-foreground transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span>Front Desk</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href={bookHref}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-accent-foreground bg-accent px-5 py-2.5 font-heading text-base font-extrabold text-accent-foreground transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Plus className="size-5 shrink-0" aria-hidden="true" />
                <span>Book a seat</span>
              </Link>
            )}
          </div>
        </header>

        {/* Section: Screen Reader Live Updates */}
        <p className="sr-only" aria-live="polite">
          {liveStatusMessage}
        </p>

        {/* Section: Two-Option Tab Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-paper-line dark:border-zinc-700">
          <div
            role="tablist"
            aria-label={isAdmin ? "Admin booking views" : "Booking views"}
            className="flex items-center gap-2 sm:gap-6 overflow-x-auto"
          >
            <button
              ref={upcomingTabRef}
              id={upcomingTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === "upcoming"}
              tabIndex={activeTab === "upcoming" ? 0 : -1}
              onClick={() => handleSelectTab("upcoming")}
              onKeyDown={(e) => handleTabKeyDown(e, "upcoming")}
              className={`relative inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-2.5 px-2 sm:px-3 py-3 font-heading text-base sm:text-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                activeTab === "upcoming"
                  ? "text-foreground after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-3 after:border-foreground dark:after:border-accent"
                  : "text-[#3d372c] hover:text-foreground dark:text-zinc-300 dark:hover:text-white"
              }`}
            >
              <Calendar className="size-5 shrink-0" aria-hidden="true" />
              <span>{upcomingTabLabel}</span>
              <span
                className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs sm:text-sm font-extrabold tabular-nums ${
                  activeTab === "upcoming"
                    ? "bg-accent text-accent-foreground"
                    : "border border-paper-line bg-paper text-paper-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                }`}
              >
                {futureRows.length}
              </span>
            </button>

            <button
              ref={historyTabRef}
              id={historyTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === "history"}
              tabIndex={activeTab === "history" ? 0 : -1}
              onClick={() => handleSelectTab("history")}
              onKeyDown={(e) => handleTabKeyDown(e, "history")}
              className={`relative inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-2.5 px-2 sm:px-3 py-3 font-heading text-base sm:text-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                activeTab === "history"
                  ? "text-foreground after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-3 after:border-foreground dark:after:border-accent"
                  : "text-[#3d372c] hover:text-foreground dark:text-zinc-300 dark:hover:text-white"
              }`}
            >
              <History className="size-5 shrink-0" aria-hidden="true" />
              <span>{historyTabLabel}</span>
              {hasLoadedHistory && (
                <span
                  className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-xs sm:text-sm font-extrabold tabular-nums ${
                    activeTab === "history"
                      ? "bg-accent text-accent-foreground"
                      : "border border-paper-line bg-paper text-paper-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  }`}
                >
                  {historyRows.length}
                </span>
              )}
            </button>
          </div>

          <div className="pb-2 flex items-center gap-3">
            {activeTab === "upcoming" && onFetchFutureBookings && (
              <button
                type="button"
                disabled={isRefreshingFuture}
                onClick={handleRefreshFuture}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-paper-line bg-paper px-3.5 py-2 text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:border-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-400 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <RotateCw
                  className={`size-4 shrink-0 ${isRefreshingFuture ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{isRefreshingFuture ? "Refreshing..." : "Refresh"}</span>
              </button>
            )}

            {activeTab === "history" && onFetchBookingHistory && (
              <button
                type="button"
                disabled={isLoadingHistory}
                onClick={() => void loadBookingHistory(true)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-paper-line bg-paper px-3.5 py-2 text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:border-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-400 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <RotateCw
                  className={`size-4 shrink-0 ${isLoadingHistory ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{isLoadingHistory ? "Loading..." : "Refresh"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Section: Active Tab Panel */}
        <section
          role="tabpanel"
          aria-labelledby={activeTabId}
          className="rounded-2xl border-2 border-paper-line bg-paper text-paper-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 overflow-hidden"
        >
          {/* Desktop Ledger Column Headers */}
          {((activeTab === "upcoming" && futureRows.length > 0) ||
            (activeTab === "history" &&
              !isLoadingHistory &&
              !historyError &&
              historyRows.length > 0)) && (
            <div
              aria-hidden="true"
              className={`hidden lg:grid gap-4 items-center border-b-2 border-paper-line bg-paper-track px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-[#3d372c] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 ${getRowGridClass(role)}`}
            >
              {isAdmin && <span>Customer</span>}
              <span>Date &amp; Time</span>
              <span>{isAdmin ? "Stations & Players" : "Session & Stations"}</span>
              <span>Status</span>
              <span>Amount</span>
              {!isAdmin && <span className="text-right">Actions</span>}
            </div>
          )}

          {/* Panel Body */}
          {activeTab === "history" && isLoadingHistory ? (
            <div
              role="status"
              aria-label="Loading past bookings"
              className="divide-y divide-paper-line dark:divide-zinc-700"
            >
              <BookingRowSkeleton role={role} />
              <BookingRowSkeleton role={role} />
              <BookingRowSkeleton role={role} />
            </div>
          ) : activeTab === "history" && historyError ? (
            <div
              role="alert"
              className="px-6 py-12 flex flex-col items-center text-center"
            >
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border-2 border-red-800 bg-red-700 text-white dark:border-red-500 dark:bg-red-600">
                <AlertCircle className="size-7" aria-hidden="true" />
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-paper-foreground dark:text-zinc-100">
                Unable to load past bookings
              </h2>
              <p className="mt-2 max-w-md text-base font-medium text-[#3d372c] dark:text-zinc-200">
                {historyError}
              </p>
              {onFetchBookingHistory && (
                <button
                  type="button"
                  onClick={() => void loadBookingHistory(true)}
                  className="mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-accent-foreground bg-accent px-5 py-2.5 font-heading text-base font-extrabold text-accent-foreground transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <RotateCw className="size-4 shrink-0" aria-hidden="true" />
                  <span>Try again</span>
                </button>
              )}
            </div>
          ) : displayedRows.length === 0 ? (
            <EmptyBookingsState
              role={role}
              activeTab={activeTab}
              bookHref={bookHref}
            />
          ) : (
            <ul
              role="list"
              className="divide-y divide-paper-line dark:divide-zinc-700"
            >
              {displayedRows.map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  role={role}
                  nowMs={nowMs}
                  ticketBaseHref={ticketBaseHref}
                  isArmedArchive={armedArchiveId === booking.id}
                  isArchiving={archivingId === booking.id}
                  onArmArchive={handleArmArchive}
                  onCancelArmArchive={clearArmedArchive}
                  onConfirmArchive={handleConfirmArchive}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
