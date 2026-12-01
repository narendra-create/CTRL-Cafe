"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  CupSoda,
  Gamepad2,
  Lock,
  Minus,
  Monitor,
  Plus,
  RotateCw,
  ScanLine,
} from "lucide-react";
import { DatePickerSimple } from "@/components/Date-Picker";
import { TimePicker } from "@/components/ui/time-picker";
import { toast } from "@/components/ui/toast";
import {
  createTimeSlots,
  getIndiaDateKey,
  getOperatingHours,
  minutesToTime,
  toIndiaDateTime,
  toMinutes,
} from "@/lib/utils/tools";
import {
  offlineBookingInput,
  offlineBookingSchema,
} from "@/lib/validations/bookingValidation";
import { DeviceWithStations } from "@/types/deviceTypes";
import {
  AdminQuickLinkItem,
  CheckRedeemCodeResult,
  CheckSlotsResult,
  DeviceCategoryTab,
  UpcomingBookingItem,
  WalkInPaymentMethod,
  WalkInSelectedStation,
  WalkInSubmitResult,
} from "@/types/dashboardTypes";

/* Section: Constants */
const CATEGORY_ORDER: Array<{ key: DeviceCategoryTab; label: string }> = [
  { key: "console", label: "Console" },
  { key: "pc", label: "PC" },
  { key: "vr", label: "VR" },
  { key: "arcade", label: "Arcade" },
];

const PAYMENT_OPTIONS: Array<{ key: WalkInPaymentMethod; label: string }> = [
  { key: "cash", label: "Cash" },
  { key: "counter_upi", label: "Counter UPI" },
  { key: "coupon_code", label: "Coupon code" },
];

/* Section: Helpers */
/* Function: formatTodayHeading */
export function formatTodayHeading(): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

/* Function: isDateTimeInPast */
function isDateTimeInPast(dateTimeIso: string): boolean {
  return new Date(dateTimeIso).getTime() < Date.now();
}

/* Function: formatStubTimePart */
function formatStubTimePart(
  value: string | Date,
  includePeriod: boolean,
): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const hasMinutes = date.getMinutes() !== 0;
  const formatted = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: hasMinutes ? "2-digit" : undefined,
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);

  if (includePeriod) return formatted.toLowerCase();
  return formatted.replace(/\s?(am|pm)$/i, "").trim();
}

/* Function: formatStubTimeRange */
function formatStubTimeRange(start: string | Date, end: string | Date): string {
  const startDate = new Date(start);
  const endDate = new Date(end);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return `${String(start)} to ${String(end)}`;
  }

  const startPeriod = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: true,
    timeZone: "Asia/Kolkata",
  })
    .format(startDate)
    .slice(-2)
    .toLowerCase();

  const endPeriod = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: true,
    timeZone: "Asia/Kolkata",
  })
    .format(endDate)
    .slice(-2)
    .toLowerCase();

  const startText = formatStubTimePart(startDate, startPeriod !== endPeriod);
  const endText = formatStubTimePart(endDate, true);

  return `${startText} to ${endText}`;
}

/* Function: buildStationDisplayName */
function buildStationDisplayName(
  deviceName: string,
  frontendLabel: string,
): string {
  if (!frontendLabel) return deviceName;
  return `${deviceName} · ${frontendLabel}`;
}

/* Function: renderQuickLinkIcon */
function renderQuickLinkIcon(id: AdminQuickLinkItem["id"]) {
  if (id === "devices") {
    return <Monitor className="size-8 lg:size-9 shrink-0" strokeWidth={1.9} />;
  }
  if (id === "snacks") {
    return <CupSoda className="size-8 lg:size-9 shrink-0" strokeWidth={1.9} />;
  }
  return <Gamepad2 className="size-8 lg:size-9 shrink-0" strokeWidth={1.9} />;
}

/* Section: Header */
/* Function: AdminDashboardHeader */
export function AdminDashboardHeader({ todayLabel }: { todayLabel: string }) {
  return (
    <header className="mb-6 lg:mb-8">
      <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-none text-foreground">
        Front desk
      </h1>
      <p
        suppressHydrationWarning
        className="mt-2 text-base lg:text-lg font-medium text-muted-foreground"
      >
        {todayLabel}
      </p>
    </header>
  );
}

/* Section: Scan Ticket Card */
/* Function: ScanTicketCard */
export function ScanTicketCard({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="group flex min-h-48 lg:min-h-52 items-end justify-between gap-4 rounded-3xl border-2 border-accent-foreground bg-accent p-6 lg:p-7 text-accent-foreground transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div>
        <span className="block font-heading text-3xl lg:text-4xl font-extrabold tracking-tight leading-none">
          Scan ticket
        </span>
        <p className="mt-2.5 text-sm lg:text-base font-semibold text-accent-foreground">
          Check a guest in at the counter
        </p>
      </div>
      <div className="shrink-0">
        <ScanLine
          className="size-16 sm:size-20 lg:size-24 text-accent-foreground transition-transform duration-300 motion-safe:group-hover:scale-105"
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

/* Section: Booked Next List */
/* Function: BookedNextSection */
export function BookedNextSection({
  bookings,
}: {
  bookings: UpcomingBookingItem[];
}) {
  return (
    <section aria-labelledby="booked-next-heading">
      <h2
        id="booked-next-heading"
        className="mb-3 font-heading text-lg lg:text-xl font-bold text-foreground"
      >
        Booked next, so you don&apos;t double-book
      </h2>

      {bookings.length === 0 ? (
        <div className="rounded-xl border border-border bg-paper dark:bg-muted p-4 text-sm lg:text-base font-medium text-muted-foreground">
          No upcoming bookings scheduled next.
        </div>
      ) : (
        <ol className="grid gap-3">
          {bookings.map((booking) => (
            <li
              key={booking.id}
              className="flex items-stretch overflow-hidden rounded-xl border border-foreground/20"
            >
              <div className="flex-1 bg-destructive px-4 py-3.5 text-white bg-linear-to-b from-[#E02A35] to-[#A81A24]">
                <span className="block text-base lg:text-lg font-bold leading-snug">
                  {booking.name}
                </span>
                <span className="mt-0.5 block text-sm lg:text-base font-medium text-white">
                  {booking.bookedStations.join(", ")}
                </span>
              </div>
              <time
                dateTime={
                  booking.startTime instanceof Date
                    ? booking.startTime.toISOString()
                    : String(booking.startTime)
                }
                className="flex w-24 sm:w-28 shrink-0 items-center justify-center border-l-2 border-dashed border-foreground/60 bg-[#232323] px-2 py-3 text-center text-sm lg:text-base font-bold text-accent"
              >
                {formatStubTimeRange(booking.startTime, booking.endTime)}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/* Section: Quick Management Links */
/* Function: ManagementLinksGrid */
export function ManagementLinksGrid({
  links,
}: {
  links: AdminQuickLinkItem[];
}) {
  return (
    <nav
      aria-label="Admin management"
      className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pb-2"
    >
      {links.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className="group flex items-center gap-3.5 rounded-xl border-2 border-paper-foreground bg-paper p-4 text-paper-foreground shadow-[0_6px_0_var(--paper-line)] dark:shadow-[0_6px_0_var(--paper-muted)] transition-all duration-100 hover:bg-accent hover:text-accent-foreground hover:border-accent-foreground hover:shadow-[0_6px_0_var(--accent-foreground)] active:translate-y-1 active:shadow-[0_1px_0_var(--accent-foreground)] sm:min-h-36 sm:flex-col sm:items-start sm:justify-between sm:gap-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span>{renderQuickLinkIcon(item.id)}</span>
          <div>
            <span className="block font-heading text-lg lg:text-xl font-extrabold leading-tight tracking-tight">
              {item.title}
            </span>
            <span className="mt-1 block text-xs lg:text-sm font-semibold text-paper-muted group-hover:text-accent-foreground">
              {item.description}
            </span>
          </div>
        </Link>
      ))}
    </nav>
  );
}

/* Section: Walk-In Booking Form */
/* Function: WalkInBookingForm */
export function WalkInBookingForm({
  devices,
  onCreateWalkInBooking,
  onOfflineBooking,
  onCheckRedeemCode,
  onCheckSlots,
}: {
  devices: DeviceWithStations[];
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
}) {
  const formHeadingId = useId();
  const guestNameId = useId();
  const guestPhoneId = useId();
  const startTimeId = useId();
  const endTimeId = useId();
  const paidAmountId = useId();
  const paidAmountHelpId = useId();
  const redeemCodeId = useId();
  const redeemErrorId = `${redeemCodeId}-error`;
  const metaStatusId = useId();
  const redeemInputRef = useRef<HTMLInputElement>(null);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [date, setDate] = useState<string>(() => getIndiaDateKey());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("20:00");
  const [activeCategory, setActiveCategory] =
    useState<DeviceCategoryTab>("console");
  const [refreshedDevices, setRefreshedDevices] = useState<
    DeviceWithStations[] | null
  >(null);
  const [isLoadingDevices, setIsLoadingDevices] = useState(false);
  const [deviceFetchError, setDeviceFetchError] = useState<string | null>(null);
  const [selectedStations, setSelectedStations] = useState<
    Record<string, WalkInSelectedStation>
  >({});
  const [paymentMethod, setPaymentMethod] =
    useState<WalkInPaymentMethod>("cash");
  const [redeemCode, setRedeemCode] = useState("");
  const [isRedeemLocked, setIsRedeemLocked] = useState(false);
  const [checkingCode, setCheckingCode] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemPoints, setRedeemPoints] = useState<string | number | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const deviceList = refreshedDevices ?? devices;
  const operatingHours = getOperatingHours(date);
  const startTimeSlots = createTimeSlots(
    operatingHours.open,
    operatingHours.close - 30,
  );
  const endTimeSlots = startTime
    ? createTimeSlots(toMinutes(startTime) + 30, operatingHours.close)
    : [];

  const visibleStations = deviceList
    .filter((device) => device.type === activeCategory)
    .flatMap((device) =>
      device.game_stations.map((station) => ({
        stationId: station.id,
        stationLabel: buildStationDisplayName(
          device.deviceName,
          station.frontendLabel,
        ),
        maxPlayers: device.maxPlayers,
        hourlyRate: Number(device.hourlyRate),
        isBooked: station.isBooked,
        isActive: station.isActive,
      })),
    );

  const selectedList = Object.values(selectedStations);
  const startMinutes = startTime ? toMinutes(startTime) : 0;
  const endMinutes = endTime ? toMinutes(endTime) : 0;
  const durationHours =
    startTime && endTime ? Math.max(0, (endMinutes - startMinutes) / 60) : 0;

  const totalPlayers = selectedList.reduce(
    (sum, item) => sum + item.playersCount,
    0,
  );
  const totalAmount = selectedList.reduce(
    (sum, item) => sum + item.hourlyRate * item.playersCount * durationHours,
    0,
  );
  const trimmedPaidAmount = paidAmountInput.trim();
  const parsedPaidAmount =
    trimmedPaidAmount !== "" ? Number(trimmedPaidAmount) : null;
  const hasValidCustomPaidAmount =
    parsedPaidAmount !== null &&
    Number.isFinite(parsedPaidAmount) &&
    parsedPaidAmount > 0;
  const isPaidAmountValid =
    trimmedPaidAmount === "" || hasValidCustomPaidAmount;
  const isRedeemCodeValid =
    redeemCode.trim().length > 0 && isRedeemLocked && redeemError === null;
  const redeemValue = isRedeemCodeValid ? Number(redeemPoints ?? 0) : 0;
  const appliedDiscount = Math.min(redeemValue, totalAmount);
  const discountedTotalAmount = Math.max(0, totalAmount - appliedDiscount);
  const finalPaidAmount = hasValidCustomPaidAmount
    ? parsedPaidAmount
    : discountedTotalAmount;

  const isFormReady =
    guestName.trim().length > 0 &&
    guestPhone.length === 10 &&
    Boolean(date) &&
    Boolean(startTime) &&
    Boolean(endTime) &&
    endMinutes > startMinutes &&
    durationHours >= 0.5 &&
    selectedList.length > 0 &&
    totalPlayers >= 1 &&
    isPaidAmountValid &&
    Boolean(paymentMethod) &&
    (paymentMethod !== "coupon_code" || isRedeemCodeValid);

  /* Function: handleCheckSlots */
  async function handleCheckSlots() {
    if (!startTime || !endTime || endMinutes <= startMinutes) {
      toast.add({
        type: "error",
        title: "Invalid time range",
        description: "Pick a valid start and end time before refreshing slots.",
      });
      return;
    }

    if (!onCheckSlots) {
      toast.add({
        type: "info",
        title: "Slots refreshed (demo)",
        description: "Connect onCheckSlots to check live station availability.",
      });
      return;
    }

    setIsLoadingDevices(true);
    setDeviceFetchError(null);
    try {
      const checkStartTime = toIndiaDateTime(date, startTime);
      const checkEndTime = toIndiaDateTime(date, endTime);
      const result = await onCheckSlots(checkStartTime, checkEndTime);
      if (result.error) {
        setDeviceFetchError(result.error);
        return;
      }

      const nextDevices = result.data ?? [];
      setRefreshedDevices(nextDevices);

      const availableIds = new Set(
        nextDevices.flatMap((device) =>
          device.game_stations
            .filter((station) => station.isActive && !station.isBooked)
            .map((station) => station.id),
        ),
      );

      setSelectedStations((prev) => {
        const next: Record<string, WalkInSelectedStation> = {};
        for (const [id, item] of Object.entries(prev)) {
          if (availableIds.has(id)) {
            next[id] = item;
          }
        }
        return next;
      });
    } catch {
      setDeviceFetchError("Could not connect to server. Please try again.");
    } finally {
      setIsLoadingDevices(false);
    }
  }

  /* Function: handleDateChange */
  function handleDateChange(nextDate: string) {
    const hours = getOperatingHours(nextDate);
    const currentStart = startTime ? toMinutes(startTime) : -1;

    const nextStart =
      currentStart >= hours.open && currentStart <= hours.close - 30
        ? startTime
        : minutesToTime(hours.open);

    const nextStartMinutes = toMinutes(nextStart);
    const currentEnd = endTime ? toMinutes(endTime) : -1;

    const nextEnd =
      currentEnd > nextStartMinutes && currentEnd <= hours.close
        ? endTime
        : minutesToTime(Math.min(nextStartMinutes + 60, hours.close));

    setDate(nextDate);
    setStartTime(nextStart);
    setEndTime(nextEnd);
  }

  /* Function: handleToggleStation */
  function handleToggleStation(station: {
    stationId: string;
    stationLabel: string;
    hourlyRate: number;
    maxPlayers: number;
    isBooked: boolean;
    isActive: boolean;
  }) {
    if (station.isBooked || !station.isActive) return;

    setSelectedStations((prev) => {
      if (prev[station.stationId]) {
        const next = { ...prev };
        delete next[station.stationId];
        return next;
      }

      return {
        ...prev,
        [station.stationId]: {
          stationId: station.stationId,
          stationLabel: station.stationLabel,
          hourlyRate: station.hourlyRate,
          maxPlayers: station.maxPlayers,
          playersCount: 1,
        },
      };
    });
  }

  /* Function: handleAdjustPlayers */
  function handleAdjustPlayers(stationId: string, delta: number) {
    setSelectedStations((prev) => {
      const current = prev[stationId];
      if (!current) return prev;

      const nextCount = current.playersCount + delta;
      if (nextCount < 1) {
        const next = { ...prev };
        delete next[stationId];
        return next;
      }

      if (nextCount > current.maxPlayers) {
        return prev;
      }

      return {
        ...prev,
        [stationId]: {
          ...current,
          playersCount: nextCount,
        },
      };
    });
  }

  /* Function: handleCheckRedeemCode */
  async function handleCheckRedeemCode() {
    if (isRedeemLocked || checkingCode) return;

    const trimmedCode = redeemCode.trim();
    if (!trimmedCode) {
      setRedeemError("Please enter a redeem code");
      redeemInputRef.current?.focus();
      return;
    }

    if (onCheckRedeemCode) {
      setCheckingCode(true);
      try {
        const result = await onCheckRedeemCode(trimmedCode);
        if (!result.success) {
          setRedeemError(result.message ?? "Invalid redeem code");
          redeemInputRef.current?.focus();
          return;
        }
        setRedeemPoints(result.currentPoints ?? 0);
      } catch {
        setRedeemError("Something went wrong while checking redeem code");
        redeemInputRef.current?.focus();
        return;
      } finally {
        setCheckingCode(false);
      }
    } else {
      setRedeemError("Unable To check - Server Error");
    }

    setRedeemCode(trimmedCode.toUpperCase());
    setRedeemError(null);
    setIsRedeemLocked(true);
  }

  /* Function: handleChangeRedeemCode */
  function handleChangeRedeemCode() {
    setRedeemCode("");
    setIsRedeemLocked(false);
    setRedeemError(null);
    setRedeemPoints(null);
    requestAnimationFrame(() => {
      redeemInputRef.current?.focus();
    });
  }

  /* Function: handleSubmit */
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    if (!startTime || !endTime || endMinutes <= startMinutes) {
      toast.add({
        type: "error",
        title: "Invalid time range",
        description: "Pick a valid start and end time within operating hours.",
      });
      return;
    }

    const startDateTime = toIndiaDateTime(date, startTime);
    const endDateTime = toIndiaDateTime(date, endTime);
    if (isDateTimeInPast(startDateTime)) {
      toast.add({
        type: "error",
        title: "Past time selected",
        description: "You cannot create a booking for a time slot in the past.",
      });
      return;
    }

    if (selectedList.length === 0) {
      toast.add({
        type: "error",
        title: "No station selected",
        description: "Pick at least one station to create a booking.",
      });
      return;
    }

    if (!isPaidAmountValid) {
      toast.add({
        type: "error",
        title: "Invalid paid amount",
        description: "Paid amount must be greater than 0.",
      });
      return;
    }

    if (paymentMethod === "coupon_code" && !isRedeemCodeValid) {
      toast.add({
        type: "error",
        title: "Redeem code required",
        description: "Verify a valid redeem code before booking.",
      });
      return;
    }

    const payload: offlineBookingInput = {
      guestName: guestName.trim(),
      guestPhone,
      startTime: startDateTime,
      endTime: endDateTime,
      gameStations: selectedList.map((item) => ({
        stationId: item.stationId,
        playersCount: item.playersCount,
      })),
      playersCount: totalPlayers,
      paymentMethod,
      paidAmount: Number(finalPaidAmount.toFixed(2)),
      redeemCode: isRedeemCodeValid
        ? redeemCode.trim().toUpperCase()
        : undefined,
    };

    const parsed = offlineBookingSchema.safeParse(payload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      toast.add({
        type: "error",
        title: "Check booking details",
        description: firstIssue?.message ?? "Please review the form inputs.",
      });
      return;
    }

    const submitBooking = onOfflineBooking ?? onCreateWalkInBooking;

    setIsSubmitting(true);
    try {
      if (submitBooking) {
        const result = await submitBooking(parsed.data);
        if (!result.success) {
          toast.add({
            type: "error",
            title: "Booking failed",
            description: result.message ?? "Could not create walk-in booking.",
          });
          return;
        }

        toast.add({
          type: "success",
          title: "Walk-in booking created",
          description: result.message ?? "Station reserved for guest.",
        });
      } else {
        toast.add({
          type: "success",
          title: "Booking created (demo)",
          description: `${parsed.data.guestName} · ${selectedList.length} station(s), ₹${Math.round(finalPaidAmount)}`,
        });
      }

      setGuestName("");
      setGuestPhone("");
      setPaidAmountInput("");
      setSelectedStations({});
      setRedeemCode("");
      setIsRedeemLocked(false);
      setRedeemError(null);
      setRedeemPoints(null);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-labelledby={formHeadingId}
      className="grid gap-4 lg:gap-5 rounded-2xl border border-border bg-paper p-5 sm:p-6 lg:p-7 text-paper-foreground dark:bg-muted dark:text-foreground"
    >
      <h2
        id={formHeadingId}
        className="font-heading text-xl lg:text-2xl font-extrabold tracking-tight"
      >
        Walk-in booking
      </h2>

      {/* Section: Guest Details */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        <div className="sm:col-span-8 grid gap-1.5">
          <label
            htmlFor={guestNameId}
            className="text-sm lg:text-base font-semibold text-paper-muted dark:text-muted-foreground"
          >
            Guest name
          </label>
          <input
            id={guestNameId}
            name="guestName"
            type="text"
            required
            autoComplete="name"
            placeholder="Walk-in guest"
            value={guestName}
            onChange={(event) => setGuestName(event.target.value)}
            className="min-h-12 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-base lg:text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-accent focus-visible:border-transparent"
          />
        </div>

        <div className="sm:col-span-4 grid gap-1.5">
          <label
            htmlFor={guestPhoneId}
            className="text-sm lg:text-base font-semibold text-paper-muted dark:text-muted-foreground"
          >
            Phone
          </label>
          <input
            id={guestPhoneId}
            name="guestPhone"
            type="tel"
            required
            minLength={10}
            maxLength={10}
            pattern="[0-9]{10}"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="Enter 10 Digit number"
            value={guestPhone}
            onChange={(event) =>
              setGuestPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
            }
            className="min-h-12 w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-base lg:text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-accent focus-visible:border-transparent"
          />
        </div>
      </div>

      {/* Section: Date & Time */}
      <div className="grid gap-2">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 items-end">
          <div className="col-span-2 sm:col-span-1">
            <DatePickerSimple
              selectedDate={date}
              onDateSelect={handleDateChange}
            />
          </div>

          <div className="col-span-1 grid gap-2">
            <label
              htmlFor={startTimeId}
              className="text-xs lg:text-sm font-bold uppercase tracking-wider text-paper-muted dark:text-muted-foreground"
            >
              Start time
            </label>
            <TimePicker
              id={startTimeId}
              ariaLabel="Start time"
              selectedDate={date}
              timeZone="Asia/Kolkata"
              placeholder="Select start time"
              options={startTimeSlots.map((slot) => slot.label)}
              value={
                startTimeSlots.find((slot) => slot.value === startTime)
                  ?.label ?? ""
              }
              onChange={(label) => {
                if (!label) {
                  setStartTime("");
                  setEndTime("");
                  return;
                }

                const selected = startTimeSlots.find(
                  (slot) => slot.label === label,
                );
                if (!selected) return;

                const nextStart = selected.value;
                const nextStartMinutes = toMinutes(nextStart);

                setStartTime(nextStart);

                if (
                  !endTime ||
                  toMinutes(endTime) <= nextStartMinutes ||
                  toMinutes(endTime) > operatingHours.close
                ) {
                  setEndTime(
                    minutesToTime(
                      Math.min(nextStartMinutes + 60, operatingHours.close),
                    ),
                  );
                }
              }}
            />
          </div>

          <div className="col-span-1 grid gap-2">
            <label
              htmlFor={endTimeId}
              className="text-xs lg:text-sm font-bold uppercase tracking-wider text-paper-muted dark:text-muted-foreground"
            >
              End time
            </label>
            <TimePicker
              id={endTimeId}
              ariaLabel="End time"
              selectedDate={date}
              timeZone="Asia/Kolkata"
              disabled={!startTime}
              placeholder="Select end time"
              options={endTimeSlots.map((slot) => slot.label)}
              value={
                endTimeSlots.find((slot) => slot.value === endTime)?.label ?? ""
              }
              onChange={(label) => {
                if (!label) {
                  setEndTime("");
                  return;
                }

                const selected = endTimeSlots.find(
                  (slot) => slot.label === label,
                );
                if (selected) {
                  setEndTime(selected.value);
                }
              }}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs lg:text-sm font-medium text-paper-muted dark:text-muted-foreground">
            {durationHours} hour{durationHours !== 1 ? "s" : ""} session · Open{" "}
            {operatingHours.isWeekend
              ? "9:00 AM - 10:00 PM on Saturdays and Sundays."
              : "10:00 AM - 8:00 PM on weekdays."}
          </p>

          <button
            type="button"
            disabled={
              isLoadingDevices ||
              !startTime ||
              !endTime ||
              endMinutes <= startMinutes
            }
            onClick={handleCheckSlots}
            className="inline-flex min-h-10 w-full sm:w-auto shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm lg:text-base font-bold text-accent-foreground transition-colors hover:brightness-95 disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-muted disabled:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <RotateCw
              className={`size-4 shrink-0 ${isLoadingDevices ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{isLoadingDevices ? "Refreshing..." : "Refresh slots"}</span>
          </button>
        </div>
      </div>

      {/* Section: Device Category Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-border">
        {CATEGORY_ORDER.map((category) => {
          const isActive = activeCategory === category.key;
          return (
            <button
              key={category.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveCategory(category.key)}
              className={`cursor-pointer border-b-4 pb-2.5 pt-1 text-base lg:text-lg font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isActive
                  ? "border-accent text-paper-foreground dark:text-foreground"
                  : "border-transparent text-paper-muted dark:text-muted-foreground hover:text-foreground"
              }`}
            >
              {category.label}
            </button>
          );
        })}
      </div>

      {/* Section: Stations Grid */}
      {isLoadingDevices ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-background p-10 text-center">
          <RotateCw
            className="size-6 animate-spin text-accent"
            aria-hidden="true"
          />
          <p className="text-sm lg:text-base font-semibold text-muted-foreground">
            Checking available devices &amp; stations...
          </p>
        </div>
      ) : deviceFetchError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive bg-background p-6 text-center"
        >
          <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
          <div>
            <h3 className="text-base lg:text-lg font-bold text-foreground">
              Unable to load devices
            </h3>
            <p className="mt-1 text-xs lg:text-sm text-muted-foreground">
              {deviceFetchError}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckSlots}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted px-4 py-2 text-sm font-bold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <RotateCw className="size-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 md:min-h-24 max-h-88 overflow-y-auto scrollbar-thumb-accent">
          {visibleStations.length === 0 ? (
            <p className="col-span-full rounded-xl border border-border bg-background p-4 text-sm lg:text-base font-medium text-muted-foreground">
              No stations found for this category.
            </p>
          ) : (
            visibleStations.map((station) => {
              const selected = selectedStations[station.stationId];
              const isSelected = Boolean(selected);
              const isUnavailable = station.isBooked || !station.isActive;

              return (
                <div
                  key={station.stationId}
                  role={isUnavailable ? undefined : "button"}
                  tabIndex={isUnavailable ? undefined : 0}
                  aria-pressed={isUnavailable ? undefined : isSelected}
                  aria-disabled={isUnavailable || undefined}
                  onClick={() => handleToggleStation(station)}
                  onKeyDown={(event) => {
                    if (isUnavailable) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleToggleStation(station);
                    }
                  }}
                  className={`flex min-h-15 ${isSelected && !isUnavailable && "min-h-38 md:min-h-24"} md:min-h-24 flex-col justify-between gap-2 rounded-xl p-3.5 transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isUnavailable
                      ? "cursor-not-allowed border border-border bg-muted text-muted-foreground"
                      : isSelected
                        ? "cursor-pointer border-2 border-accent bg-paper-track text-paper-foreground dark:bg-background dark:text-foreground"
                        : "cursor-pointer border border-border bg-background text-foreground hover:border-accent"
                  }`}
                >
                  <div>
                    <span className="block text-base lg:text-lg font-bold leading-snug">
                      {station.stationLabel}
                    </span>
                    <span className="mt-0.5 block text-xs lg:text-sm font-medium text-paper-muted dark:text-muted-foreground">
                      {station.isBooked
                        ? "Booked for this slot"
                        : !station.isActive
                          ? "Under maintenance"
                          : `Up to ${station.maxPlayers} players, ₹${station.hourlyRate}/hr each`}
                    </span>
                  </div>

                  {selected && !isUnavailable && (
                    <div
                      onClick={(event) => event.stopPropagation()}
                      className="mt-1 flex items-center justify-between rounded-xl border border-border bg-paper dark:bg-muted p-1.5 font-semibold"
                    >
                      <button
                        type="button"
                        aria-label={`Decrease players for ${station.stationLabel}`}
                        onClick={() =>
                          handleAdjustPlayers(station.stationId, -1)
                        }
                        className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-accent text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Minus className="size-4" strokeWidth={2.5} />
                      </button>
                      <span className="px-2 text-sm lg:text-base font-bold">
                        {selected.playersCount} player
                        {selected.playersCount > 1 ? "s" : ""}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase players for ${station.stationLabel}`}
                        onClick={() =>
                          handleAdjustPlayers(station.stationId, 1)
                        }
                        className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-accent text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Plus className="size-4" strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Section: Payment Method */}
      <div className="grid gap-2">
        <span className="text-sm lg:text-base font-semibold text-paper-muted dark:text-muted-foreground">
          Payment method
        </span>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_OPTIONS.map((option) => {
            const isSelected = paymentMethod === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPaymentMethod(option.key)}
                className={`min-h-12 cursor-pointer rounded-lg px-2 py-2.5 text-sm lg:text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? "border-2 border-accent bg-accent text-accent-foreground"
                    : "border border-border bg-background text-foreground hover:border-accent"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section: Redeem Code & Paid Amount */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6 grid gap-3">
          <label
            htmlFor={redeemCodeId}
            className="text-sm lg:text-base font-semibold text-paper-muted dark:text-muted-foreground"
          >
            Redeem code (required for coupon)
          </label>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                ref={redeemInputRef}
                id={redeemCodeId}
                name="redeemCode"
                type="text"
                maxLength={16}
                value={redeemCode.toUpperCase()}
                onChange={(event) => {
                  if (isRedeemLocked) return;
                  setRedeemCode(event.target.value);
                  if (redeemError) setRedeemError(null);
                }}
                readOnly={isRedeemLocked}
                aria-readonly={isRedeemLocked}
                aria-invalid={redeemError ? "true" : "false"}
                aria-describedby={redeemError ? redeemErrorId : undefined}
                placeholder="Enter code"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className={`min-h-12 w-full rounded-lg border px-3.5 py-2.5 text-base lg:text-lg font-semibold text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:border-transparent ${
                  isRedeemLocked
                    ? "border-emerald-600 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-950 pr-10 cursor-default"
                    : redeemError
                      ? "border-destructive bg-background"
                      : "border-border bg-background"
                }`}
              />
              {isRedeemLocked && (
                <Lock
                  className="size-4 text-emerald-700 dark:text-emerald-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </div>

            {!isRedeemLocked && (
              <button
                type="button"
                disabled={checkingCode}
                aria-busy={checkingCode}
                onClick={handleCheckRedeemCode}
                className="min-h-10 h-10 my-auto shrink-0 cursor-pointer rounded-lg bg-accent px-3 py-1 text-sm lg:text-base font-bold text-accent-foreground transition-colors hover:brightness-95 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {checkingCode ? "Checking..." : "Check Code"}
              </button>
            )}
          </div>

          {redeemError && (
            <p
              id={redeemErrorId}
              role="alert"
              className="flex items-center gap-1.5 text-xs lg:text-sm font-bold text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{redeemError}</span>
            </p>
          )}

          {isRedeemLocked && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p
                role="status"
                className="flex items-center gap-1.5 text-xs lg:text-sm font-bold text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>Code applied (₹{appliedDiscount} discount)</span>
              </p>
              <button
                type="button"
                onClick={handleChangeRedeemCode}
                className="py-1 text-xs lg:text-sm font-bold text-paper-foreground dark:text-foreground underline underline-offset-4 hover:text-accent cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-sm"
              >
                Change code
              </button>
            </div>
          )}

          {paymentMethod === "coupon_code" && !isRedeemCodeValid && (
            <p className="text-xs lg:text-sm font-semibold text-paper-muted dark:text-muted-foreground">
              Click Check Code to verify and apply the coupon.
            </p>
          )}
        </div>

        <div className="lg:col-span-6 grid gap-2">
          <label
            htmlFor={paidAmountId}
            className="text-sm lg:text-base font-semibold text-paper-muted dark:text-muted-foreground"
          >
            Paid amount (optional)
          </label>
          <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
            <input
              id={paidAmountId}
              name="paidAmount"
              type="number"
              min={1}
              max={99999999.99}
              step="0.01"
              inputMode="decimal"
              aria-describedby={paidAmountHelpId}
              placeholder="Auto total"
              value={paidAmountInput}
              onChange={(event) => setPaidAmountInput(event.target.value)}
              className="min-h-12 w-full xl:w-40 shrink-0 rounded-lg border border-border bg-background px-3.5 py-2.5 text-base lg:text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-accent focus-visible:border-transparent"
            />
            <p
              id={paidAmountHelpId}
              className="min-w-0 flex-1 text-xs lg:text-sm font-medium text-paper-muted dark:text-muted-foreground"
            >
              Custom counter payment. Does not change the calculated total or
              redeem discount.
            </p>
          </div>
        </div>
      </div>

      {/* Section: Form Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div aria-live="polite" aria-describedby={metaStatusId}>
          <span
            id={metaStatusId}
            className="block text-sm lg:text-base font-medium text-paper-muted dark:text-muted-foreground"
          >
            {selectedList.length} station{selectedList.length === 1 ? "" : "s"},{" "}
            {totalPlayers} player{totalPlayers === 1 ? "" : "s"},{" "}
            {Number(durationHours.toFixed(2))} hr
          </span>
          <div className="flex flex-wrap items-baseline gap-3">
            {isRedeemCodeValid ? (
              <strong className="flex items-baseline gap-2 font-heading text-3xl lg:text-4xl font-extrabold tracking-tight text-paper-foreground dark:text-foreground">
                <del className="line-through decoration-2 decoration-destructive text-paper-muted dark:text-muted-foreground">
                  ₹{Math.round(totalAmount)}
                </del>
                <span className="text-emerald-700 dark:text-emerald-400">
                  ₹{Math.round(discountedTotalAmount)}
                </span>
              </strong>
            ) : (
              <strong className="block font-heading text-3xl lg:text-4xl font-extrabold tracking-tight text-paper-foreground dark:text-foreground">
                ₹{Math.round(totalAmount)}
              </strong>
            )}

            {hasValidCustomPaidAmount && (
              <span className="inline-flex items-baseline gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-sm lg:text-base font-bold text-foreground">
                <span className="text-paper-muted dark:text-muted-foreground">
                  Custom paid:
                </span>
                <span>₹{Math.round(parsedPaidAmount)}</span>
              </span>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={!isFormReady || isSubmitting}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-7 py-3.5 text-base lg:text-lg font-extrabold text-accent-foreground transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:border disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {!isFormReady && !isSubmitting && (
            <Lock className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{isSubmitting ? "Creating..." : "Create booking"}</span>
        </button>
      </div>
    </form>
  );
}
