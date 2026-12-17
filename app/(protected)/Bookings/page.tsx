import BookingPage from "@/app/_custom-components/BookingPage";
import {
  deleteBooking,
  get20DaysUpcomingBookingsAdmin,
  getBookingHistory,
  getBookingHistoryAdmin,
  getCurrentBookings,
} from "@/lib/controllers/bookingController";
import { createClient } from "@/lib/supabase/serverClient";
import { redirect } from "next/navigation";
import React from "react";

const Bookings = async () => {
  const supabase = await createClient();
  const claims = await supabase.auth.getClaims();
  if (!claims.data?.claims) {
    redirect("/auth/login");
  }
  const accountType = claims.data?.claims?.app_metadata?.account_type;
  const CurrentResult =
    accountType === "admin"
      ? await get20DaysUpcomingBookingsAdmin()
      : await getCurrentBookings();

  if (!CurrentResult.success || !CurrentResult.data) {
    redirect("/");
  }

  if (accountType === "admin") {
    return (
      <BookingPage
        role="admin"
        dashboardHref="/Dashboard"
        futureBookings={CurrentResult.data}
        onFetchFutureBookings={get20DaysUpcomingBookingsAdmin}
        onFetchBookingHistory={getBookingHistoryAdmin}
      />
    );
  } else {
    return (
      <BookingPage
        role="user"
        bookHref="/book"
        dashboardHref="/Dashboard"
        futureBookings={CurrentResult.data}
        onFetchFutureBookings={getCurrentBookings}
        onFetchBookingHistory={getBookingHistory}
        onArchiveBooking={deleteBooking}
      />
    );
  }
};

export default Bookings;
