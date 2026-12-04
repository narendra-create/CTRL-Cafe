"use client";
import React, { useId, useRef, useState } from "react";
import {
  storedDateAndTimeKey,
  storedDevicesKey,
  storedFoodItemsKey,
  useBooking,
} from "@/app/book/Book-page-contaxt";
import { ARENAS } from "@/lib/static-data/Booking-data";
import { rupeesToPaise, toIndiaDateTime, toMinutes } from "@/lib/utils/tools";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  bookSeat,
  holdSeat,
  verifyPayment,
} from "@/lib/controllers/bookingController";
import {
  BookSeatInput,
  SeatHoldeInput,
} from "@/lib/validations/bookingValidation";
import Script from "next/script";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";

type BookingSidebarProps = {
  onCheckRedeemCode?: (code: string) => Promise<{
    success: boolean;
    message?: string;
    currentPoints?: string | number;
  }>;
};

/* Section: Main Component */
export default function BookingSidebar({
  onCheckRedeemCode,
}: BookingSidebarProps) {
  const {
    setSelectedDevices,
    selectedDevices,
    startTime,
    endTime,
    selectedFoods,
    date,
    redeemCode,
    setRedeemCode,
    isRedeemLocked,
    setIsRedeemLocked,
    redeemError,
    setRedeemError,
    clearRedeemCode,
    redeemPoints,
    setRedeemPoints,
    activeBookingId,
    setActiveBookingId,
  } = useBooking();

  const [error, seterror] = useState<string | null>(null);
  const [pending, setpending] = useState(false);
  const [checkingCode, setCheckingCode] = useState(false);
  const redeemInputId = useId();
  const redeemErrorId = `${redeemInputId}-error`;
  const redeemInputRef = useRef<HTMLInputElement>(null);
  //defining some navigation things
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  //Getting booking id from params if it has it
  const bookingId = searchParams.get("bookingId");

  //Deciding the step
  const isFoodStep = pathname.startsWith("/book/snacks");
  const isReviewStep = pathname.startsWith("/book/review");

  const durationHours =
    startTime && endTime
      ? Math.max(0, (toMinutes(endTime) - toMinutes(startTime)) / 60)
      : 0;

  const proceedLabel = pending
    ? "Processing.."
    : isReviewStep
      ? "Pay Now"
      : isFoodStep
        ? "Review Booking"
        : "Proceed To Snacks";

  // Price calculation becomes 3 clean lines:
  const devicePrices = selectedDevices.reduce(
    (sum, device) =>
      sum +
      Number(device.hourlyRate) *
        Number(device.players) *
        Number(durationHours),
    0,
  );

  const totalDevices = selectedDevices.length;
  const totalPlayers = selectedDevices.reduce((sum, d) => sum + d.players, 0);
  const foodItemPrices = selectedFoods.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0,
  );

  const appliedDiscount = Math.min(Number(redeemPoints), devicePrices);
  const grandTotal = devicePrices + foodItemPrices;
  const discountedGrandTotal = Math.max(0, grandTotal - appliedDiscount);
  const hasValidTime = Boolean(startTime && endTime && durationHours >= 0.5);
  const canProceed = totalDevices > 0 && hasValidTime;
  const showSkipButton =
    !isFoodStep &&
    !isReviewStep &&
    selectedDevices.length > 0 &&
    activeBookingId;

  function handleClearAll() {
    setSelectedDevices([]);
  }

  async function handleHold() {
    setpending(true);
    try {
      if (selectedDevices.length <= 0) {
        return;
      }
      const totalplayers = selectedDevices.reduce(
        (sum, d) => sum + d.players,
        0,
      );
      const payload: SeatHoldeInput = {
        gameStations: selectedDevices.map((d) => {
          return {
            playersCount: d.players,
            stationId: d.id,
          };
        }),
        playersCount: totalplayers,
        endTime: toIndiaDateTime(date, endTime),
        startTime: toIndiaDateTime(date, startTime),
      };
      const result = await holdSeat(payload);
      if (!result.success || !result.data) {
        seterror(result.message!);
        setTimeout(() => {
          seterror(null);
        }, 10000);
        return;
      }
      setActiveBookingId(result.success && result.data ? result.data.id : null);
      router.push(`/book/snacks?bookingId=${result.data?.id ?? null}`);
    } catch (err) {
      seterror("Something Went wrong");
      setTimeout(() => {
        seterror(null);
      }, 10000);
    } finally {
      setpending(false);
    }
  }

  async function handleBook() {
    setpending(true);
    if (!bookingId || bookingId.length === 0) {
      const msg = "Please Provide bookingId";
      seterror(msg);
      setTimeout(() => {
        seterror(null);
      }, 10000);
      toast.add({ type: "error", title: "Missing Booking", description: msg });
      setpending(false);
      return;
    }
    // Safety check for Razorpay SDK availability
    if (discountedGrandTotal !== 0) {
      if (typeof window === "undefined" || !(window as any).Razorpay) {
        const msg =
          "Payment gateway is still loading. Please try again in a few seconds.";
        seterror(msg);
        setTimeout(() => {
          seterror(null);
        }, 10000);
        toast.add({
          type: "warning",
          title: "Please wait",
          description: msg,
        });
        setpending(false);
        return;
      }
    }
    try {
      const payload: BookSeatInput = {
        bookingId: bookingId,
        foodItems: selectedFoods.map((food) => {
          return {
            foodItemId: food.id,
            qty: food.quantity,
          };
        }),
        redeemCode:
          redeemCode.length > 5 && isRedeemLocked && redeemError === null
            ? redeemCode
            : undefined,
      };
      const result = await bookSeat(payload);
      if (!result.success || !result.data) {
        const msg = result.message ?? "Booking failed. Redirecting...";
        seterror(msg);
        setTimeout(() => {
          seterror(null);
        }, 10000);
        toast.add({
          type: "error",
          title: "Booking Failed",
          description: msg,
        });
        return setTimeout(() => {
          router.push("/book");
        }, 5000);
      }

      if (
        result.data.updatedBooking.bookingStatus === "confirmed" &&
        !result.data.razorpay_orderId
      ) {
        toast.add({
          type: "success",
          title: "Booking Confirmed!",
          description: "Your session is booked using your redeem code.",
        });
        localStorage.removeItem(storedDevicesKey);
        localStorage.removeItem(storedDateAndTimeKey);
        localStorage.removeItem(storedFoodItemsKey);
        router.push(
          `/payment/success?bookingId=${result.data.updatedBooking.id}`,
        );
        return;
      }

      if (!result.data?.razorpay_orderId) {
        const msg =
          result.message ?? "Razorpay Order Id not found. Redirecting...";
        seterror(msg);
        setTimeout(() => {
          seterror(null);
        }, 10000);
        toast.add({
          type: "error",
          title: "Booking Failed",
          description: msg,
        });
        return setTimeout(() => {
          router.push("/book");
        }, 5000);
      } else {
        const supabase = createClient();
        const claims = await supabase.auth.getClaims();
        if (!claims.data) {
          toast.add({
            type: "error",
            title: "Authentication Required",
            description: "Please sign in to complete your booking.",
          });
          return;
        }
        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY,
          amount: rupeesToPaise(result.data.payableAmount),
          currency: "INR",
          name: "CTRL Cafe",
          description: "For booking Gaming sesssion",
          image: `${window.location.origin}/CTRL-CAFE-ICON.webp`,
          order_id: result.data.razorpay_orderId,
          prefill: {
            name: claims.data.claims.user_metadata?.full_name ?? "Gamer",
            email: claims.data.claims.email || "",
          },
          notes: {
            Slot: `${startTime} - ${endTime}`,
            Date: new Date(date).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "long",
              year: "2-digit",
              timeZone: "Asia/Kolkata",
            }),
          },
          theme: {
            color: "#fac800",
          },
          modal: {
            ondismiss: () => {
              setpending(false);
            },
          },
          handler: async function (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) {
            try {
              setpending(true);
              const verification = await verifyPayment({
                bookingId: result.data?.updatedBooking.id ?? bookingId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });

              if (verification.success) {
                toast.add({
                  type: "success",
                  title: "Booking Confirmed!",
                  description:
                    "Your session and snacks are booked successfully.",
                });
                localStorage.removeItem(storedDevicesKey);
                localStorage.removeItem(storedDateAndTimeKey);
                localStorage.removeItem(storedFoodItemsKey);
                router.push(`/payment/success?bookingId=${bookingId}`);
              } else {
                const msg =
                  verification.message || "Payment verification failed.";
                seterror(msg);
                setTimeout(() => {
                  seterror(null);
                }, 10000);
                toast.add({
                  type: "error",
                  title: "Verification Failed",
                  description: msg,
                });
              }
            } catch {
              toast.add({
                type: "error",
                title: "Verification Error",
                description:
                  "An unexpected error occurred while verifying payment.",
              });
            } finally {
              setpending(false);
            }
          },
        };
        const razorpayClientForPayment = new (window as any).Razorpay(options);
        razorpayClientForPayment.on("payment.failed", (res: any) => {
          setpending(false);
          toast.add({
            type: "error",
            title: "Payment Failed",
            description:
              res.error?.description || "Payment could not be completed.",
          });
        });
        razorpayClientForPayment.open();
      }
    } catch (err) {
      const msg = "Something went wrong while initiating payment.";
      seterror(msg);
      setTimeout(() => {
        seterror(null);
      }, 10000);
      toast.add({
        type: "error",
        title: "Error",
        description: msg,
      });
    } finally {
      setpending(false);
    }
  }

  /* Section: Redeem Code Handlers */
  async function handleCheckRedeemCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
        setRedeemPoints(result.currentPoints ?? null);
      } catch {
        setRedeemError("Something went wrong while checking redeem code");
        redeemInputRef.current?.focus();
        return;
      } finally {
        setCheckingCode(false);
      }
    }

    setRedeemCode(trimmedCode.toUpperCase());
    setRedeemError(null);
    setIsRedeemLocked(true);
  }

  function handleChangeRedeemCode() {
    clearRedeemCode();
    setRedeemPoints(null);
    requestAnimationFrame(() => {
      redeemInputRef.current?.focus();
    });
  }

  async function handleProceed() {
    if (isReviewStep) {
      await handleBook();
    } else if (isFoodStep) {
      router.push(`/book/review?bookingId=${bookingId}`);
    } else {
      await handleHold();
    }
  }

  const isRedeemCodeValid =
    redeemCode.length > 5 && isRedeemLocked && redeemError === null;

  return (
    <>
      {/* Section: Desktop Sidebar Card */}
      <div className="lg:sticky lg:top-28 mb-5 md:mb-0 rounded-2xl border border-black/20 shadow-[0px_4px_10px_0px_#e2e8f0] dark:shadow-none dark:border-border bg-background overflow-hidden">
        {/* Razorpay CheckOut Script */}
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
        {/* Section: Sidebar Header */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <p className="text-[10px] md:text-[15px] font-extrabold tracking-[0.11em] text-muted-foreground uppercase">
              Your booking
            </p>
            {canProceed && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-[11px] font-bold text-muted-foreground hover:text-destructive transition-colors duration-150 cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          {isRedeemCodeValid ? (
            <p className="text-[22px] md:text-2xl font-bold tracking-[-0.03em] leading-tight">
              <del className="line-through decoration-2 decoration-red-500 mr-1.5">
                {canProceed ? `₹${grandTotal}` : "₹0"}
              </del>
              {canProceed && (
                <span className="text-green-600 dark:text-green-300">
                  ₹{discountedGrandTotal}
                </span>
              )}
            </p>
          ) : (
            <p className="text-[22px] md:text-2xl font-bold tracking-[-0.03em] leading-tight">
              {canProceed ? `₹${grandTotal}` : "₹0"}
            </p>
          )}
          <p className="text-[12px] md:text-[15px] text-foreground/60 dark:text-muted-foreground mt-1">
            {!canProceed
              ? totalDevices === 0
                ? "Pick a device to start"
                : !startTime || !endTime
                  ? "Select a valid time slot"
                  : "Minimum duration is 30 minutes"
              : `${totalDevices} device${totalDevices > 1 ? "s" : ""} · ${totalPlayers} player${totalPlayers > 1 ? "s" : ""} · ${durationHours} hr`}
          </p>
        </div>

        {/* Section: Sidebar Line Items */}
        <div className="px-5 py-4 min-h-[80px] border-t md:mt-3 md:pt-6 border-black/30 dark:border-foreground/30">
          {selectedDevices.length === 0 ? (
            <p className="text-[13px] text-muted-foreground text-center py-4">
              No devices selected yet.
            </p>
          ) : (
            <ul className="grid gap-3 divide-y divide-black/25">
              {selectedDevices.map((device) => {
                const DeviceTotalPrice =
                  Number(device.hourlyRate) *
                  durationHours *
                  Number(device.players);
                const discountedPrice = Math.max(
                  0,
                  DeviceTotalPrice - Number(redeemPoints),
                );

                return (
                  <li
                    key={device.id}
                    className="flex items-start justify-between gap-3 pb-3"
                  >
                    <div>
                      <p className="text-[13px] md:text-lg font-bold">
                        {device.units} x {device.deviceName}
                      </p>
                      <p className="text-[11px] md:text-[12px] text-foreground/60 dark:text-muted-foreground mt-0.5">
                        {device.players} player{device.players > 1 ? "s" : ""} ·
                        ₹{device.hourlyRate}/hr each
                      </p>
                    </div>
                    <p className="text-[13px] md:text-lg font-bold shrink-0">
                      <span
                        className={`${isRedeemCodeValid && "text-green-600 dark:text-green-300"}`}
                      >
                        ₹{DeviceTotalPrice}
                      </span>
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <span
          className={`ml-5 text-lg font-bold tracking-wide text-accent ${selectedFoods.length === 0 && "hidden"}`}
        >
          - Snacks
        </span>
        <div className="px-5 py-4 min-h-[80px] border-t md:mt-3 md:pt-6 border-black/30 dark:border-foreground/30">
          {selectedFoods.length === 0 ? (
            <p className="text-[13px] text-muted-foreground text-center py-4">
              No Snacks ? Huh
            </p>
          ) : (
            <ul className="grid gap-3 divide-y divide-black/25">
              {selectedFoods.map((food) => {
                const total = Number(food.price) * food.quantity;
                return (
                  <li
                    key={food.id}
                    className="flex items-start justify-between gap-3 pb-3"
                  >
                    <div>
                      <p className="text-[13px] md:text-lg font-bold">
                        {food.quantity} x {food.name}
                      </p>
                      <p className="text-[11px] md:text-[12px] text-foreground/60 dark:text-muted-foreground mt-0.5">
                        ₹{food.price}/Per Count
                      </p>
                    </div>
                    <p className="text-[13px] md:text-lg font-bold shrink-0">
                      ₹{total}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Section: Sidebar Stats */}
        {canProceed && (
          <div className="mx-5 mb-4 rounded-xl bg-muted/50 border border-black/30 dark:border-border px-4 py-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[18px] font-extrabold leading-tight">
                {totalDevices}
              </p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-[0.12em] font-[600] mt-0.5">
                Devices
              </p>
            </div>
            <div className="border-x border-black/30 dark:border-border">
              <p className="text-[18px] font-[800] leading-tight">
                {totalPlayers}
              </p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-[0.12em] font-[600] mt-0.5">
                Players
              </p>
            </div>
            <div>
              <p className="text-[18px] font-[800] leading-tight">
                {durationHours}h
              </p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-[0.12em] font-[600] mt-0.5">
                Duration
              </p>
            </div>
          </div>
        )}

        {/* Section: Redeem Code */}
        <div className="mx-5 mb-4 border-t border-neutral-400 dark:border-neutral-500 pt-4">
          <form
            onSubmit={handleCheckRedeemCode}
            className="space-y-3"
            noValidate
          >
            <label
              htmlFor={redeemInputId}
              className="block text-sm font-bold text-foreground"
            >
              Have A Redeem Code ?
            </label>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  ref={redeemInputRef}
                  id={redeemInputId}
                  name="redeemCode"
                  type="text"
                  value={redeemCode.toUpperCase()}
                  onChange={(e) => {
                    if (isRedeemLocked) return;
                    setRedeemCode(e.target.value);
                    if (redeemError) setRedeemError(null);
                  }}
                  readOnly={isRedeemLocked}
                  aria-readonly={isRedeemLocked}
                  aria-invalid={redeemError ? "true" : "false"}
                  aria-describedby={redeemError ? redeemErrorId : undefined}
                  placeholder="Enter redeem code"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="done"
                  className={`w-full min-h-12 rounded-xl border px-3 py-2.5 text-base font-semibold text-foreground placeholder:text-neutral-600 dark:placeholder:text-neutral-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isRedeemLocked
                      ? "border-emerald-600 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-950 pr-9 cursor-default"
                      : redeemError
                        ? "border-red-600 dark:border-red-400 bg-background"
                        : "border-neutral-400 dark:border-neutral-500 bg-background focus-visible:border-accent"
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
                  type="submit"
                  disabled={checkingCode}
                  aria-busy={checkingCode}
                  className="min-h-12 shrink-0 rounded-xl bg-accent text-accent-foreground px-4 py-2.5 text-sm font-bold cursor-pointer transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground dark:focus-visible:ring-accent disabled:cursor-not-allowed"
                >
                  {checkingCode ? "Checking..." : "Check Code"}
                </button>
              )}
            </div>

            {redeemError && (
              <p
                id={redeemErrorId}
                role="alert"
                className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400"
              >
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{redeemError}</span>
              </p>
            )}

            {isRedeemLocked && (
              <div className="flex flex-col items-start gap-1 pt-0.5">
                <p
                  role="status"
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400"
                >
                  <CheckCircle2
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Code applied and locked</span>
                </p>
                <button
                  type="button"
                  onClick={handleChangeRedeemCode}
                  className="py-1 text-xs font-bold text-foreground underline underline-offset-4 decoration-current hover:text-amber-600 dark:hover:text-accent cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
                >
                  Change code
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Section: Sidebar CTA */}
        <div className="px-5 pb-5">
          {error && (
            <p
              role="alert"
              className="mb-2 text-xs md:text-sm font-semibold text-destructive text-center"
            >
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={handleProceed}
            disabled={!canProceed || pending}
            aria-busy={pending}
            className="w-full bg-accent text-accent-foreground rounded-xl py-3.5 text-[14px] font-bold cursor-pointer transition-all duration-150 hover:-translate-y-px hover:shadow-lg disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:translate-y-0"
          >
            {proceedLabel}
          </button>
          {showSkipButton && (
            <button
              type="button"
              onClick={() => {
                if (isFoodStep) {
                  router.push(`/book/review?bookingId=${activeBookingId}`);
                } else {
                  router.push(`/book/snacks?bookingId=${activeBookingId}`);
                }
              }}
              className="mt-2.5 w-full rounded-xl border border-black/20 dark:border-border bg-transparent py-3 text-[13px] font-bold text-foreground cursor-pointer transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Skip
            </button>
          )}
          {!canProceed && (
            <p className="text-[11px] text-muted-foreground text-center mt-2.5">
              {totalDevices === 0
                ? "Select at least one device to continue"
                : !startTime || !endTime
                  ? "Select a valid time slot to continue"
                  : "Minimum booking duration is 30 minutes"}
            </p>
          )}
        </div>
      </div>

      {/* Section: Mobile Summary Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border px-4 py-3 z-40">
        {error && (
          <p
            role="alert"
            className="mb-2 text-xs font-semibold text-destructive text-center"
          >
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[22px] font-[700] tracking-[-0.03em] leading-tight">
              {canProceed ? `₹${grandTotal}` : "₹0"}
            </p>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              {!canProceed
                ? totalDevices === 0
                  ? "Pick a device to start"
                  : !startTime || !endTime
                    ? "No valid time slot selected"
                    : "Min. 30 mins duration"
                : `${totalDevices} device${totalDevices > 1 ? "s" : ""} · ${totalPlayers} player${totalPlayers > 1 ? "s" : ""} · ${durationHours} hr`}
            </p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleProceed}
              disabled={!canProceed || pending}
              aria-busy={pending}
              className="bg-accent text-accent-foreground rounded-xl px-5 py-3 text-[14px] font-[700] cursor-pointer transition-all duration-150 whitespace-nowrap disabled:opacity-35 disabled:cursor-not-allowed"
            >
              {proceedLabel}
            </button>
            {showSkipButton && (
              <button
                type="button"
                onClick={() => {
                  if (isFoodStep) {
                    router.push(`/book/review?bookingId=${activeBookingId}`);
                  } else {
                    router.push(`/book/snacks?bookingId=${activeBookingId}`);
                  }
                }}
                className="rounded-xl border border-black/20 dark:border-border px-5 py-2 text-[12px] font-bold text-foreground cursor-pointer transition-colors hover:bg-muted/60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Skip
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export { BookingSidebar };
