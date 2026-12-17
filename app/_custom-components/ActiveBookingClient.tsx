"use client";
import { getActiveBooking } from "@/lib/controllers/bookingController";
import RetryBookingCard, {
  ActiveBookingHold,
} from "@/app/_custom-components/cards/RetryBookingCard";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const HIDDEN_PREFIXES = ["/book", "/payment", "/auth", "/admin"];

export default function ActiveBookingPopup() {
  const path = usePathname();
  const [booking, setBooking] = useState<ActiveBookingHold | null>(null);

  const isHiddenRoute = HIDDEN_PREFIXES.some((p) => path.startsWith(p));

  useEffect(() => {
    if (isHiddenRoute) return;
    let cancelled = false;
    getActiveBooking().then((res) => {
      if (cancelled) return;
      setBooking(res.success && res.data ? res.data : null);
    });

    return () => {
      cancelled = true;
    };
  }, [path, isHiddenRoute]);

  if (isHiddenRoute || !booking) {
    return null;
  }
  return (
    <RetryBookingCard
      booking={booking}
      continueHref={`/book/snacks?bookingId=${booking.bookingId}`}
    />
  );
}
