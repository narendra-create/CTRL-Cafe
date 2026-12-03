import { getActiveBooking } from "@/lib/controllers/bookingController";
import RetryBookingCard from "@/app/custom-components/cards/RetryBookingCard";

export default async function ActiveBookingPopup() {
  const res = await getActiveBooking();
  if (!res.success || !res.data) {
    return null;
  }

  return (
    <RetryBookingCard
      booking={res.data}
      continueHref={`/book/snacks?bookingId=${res.data.bookingId}`}
    />
  );
}
