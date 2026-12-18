import { BookingProvider } from "@/app/book/Book-page-contaxt";
import BookingSidebar from "@/app/_custom-components/Booking-Sidebar";
import { checkRedeemCode } from "@/lib/actions/rewardActions";
import { getActiveBooking } from "@/lib/controllers/bookingController";
import React, { ReactNode } from "react";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { getClientIp } from "@/lib/utils/helperFunctions";

const layout = async ({ children }: { children: ReactNode }) => {
  const result = await getActiveBooking();
  const activeBookingId =
    result.success && result.data ? result.data.bookingId : null;

  async function handleCheckRedeemCode(code: string) {
    "use server";
    const ip = await getClientIp();
    const rl = await checkRateLimit(
      "redeemCheck",
      `checkRedeemCodeWrapper:ip:${ip}`,
    );
    if (!rl.allowed) {
      return {
        success: false,
        message: `Limit Reached, Try again after ${rl.retryAfterSeconds}s`,
      };
    }
    return await checkRedeemCode(code);
  }

  return (
    <BookingProvider initialActiveBookingId={activeBookingId}>
      <main className="md:flex w-full md:w-[92vw] md:ml-20 mt-20 md:mt-25">
        <div className="w-full md:pr-20 px-4">{children}</div>
        <aside className="md:w-[28vw] px-4 mt-10 md:mt-35 md:px-2">
          <BookingSidebar onCheckRedeemCode={handleCheckRedeemCode} />
        </aside>
      </main>
    </BookingProvider>
  );
};

export default layout;
