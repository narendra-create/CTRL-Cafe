"use client";

import React from "react";
import {
  BookingHistoryBand,
  ComingUpSection,
  CurrentSessionSection,
  FavouriteGamesSection,
  UserDashboardHeroBand,
} from "@/app/_custom-components/ui-sections/Dashboard-Sections";
import {
  UserDashboardBookingItem,
  UserDashboardProps,
} from "@/types/dashboardTypes";

/* Section: Placeholder Data */
/* -placeholder-value */
const PLACEHOLDER_FULL_NAME = "Narendra";

/* -placeholder-value */
const PLACEHOLDER_REWARD_POINTS = 50;

/* -placeholder-value */
const PLACEHOLDER_GOAL_POINTS = 65;

/* -placeholder-value */
const PLACEHOLDER_CURRENT_SESSION: UserDashboardBookingItem = {
  id: "mock-active-session-1",
  startTime: new Date(Date.now() - 78 * 60 * 1000),
  endTime: new Date(Date.now() + 72 * 60 * 1000),
  playersCount: 5,
  bookingStatus: "confirmed",
  bookedStations: ["PS5-1", "PC-2"],
};

/* Section: Main Component */
/* Function: UserDashboard */
export default function UserDashboard({
  fullName,
  rewardPoints,
  goalPoints,
  currentSession,
  upcomingBookings,
  totalUpcomingCount,
  totalSessionsCount,
  totalHoursPlayed,
  bookHref = "/book",
  rewardsHref = "/Rewards",
  allBookingsHref = "/Bookings",
  historyHref = "/Bookings",
  ticketBaseHref = "/Bookings/Ticket",
}: UserDashboardProps) {
  return (
    <main className="w-full flex-1 bg-background text-foreground scrollbar-none">
      <UserDashboardHeroBand
        fullName={fullName}
        rewardPoints={rewardPoints ?? 0}
        goalPoints={goalPoints ?? 65}
        bookHref={bookHref}
        rewardsHref={rewardsHref}
      />

      <div className="grid w-full grid-cols-1 gap-8 px-5 py-8 sm:px-6 sm:py-10 lg:grid-cols-12 lg:gap-14 lg:px-12 lg:py-14 xl:px-16">
        <div className="lg:col-span-7">
          <CurrentSessionSection
            currentSession={currentSession}
            bookHref={bookHref}
            ticketBaseHref={ticketBaseHref}
          />
        </div>

        <div className="lg:col-span-5">
          <ComingUpSection
            upcomingBookings={upcomingBookings ?? []}
            totalUpcomingCount={totalUpcomingCount ?? 0}
            allBookingsHref={allBookingsHref}
            ticketBaseHref={ticketBaseHref}
          />
        </div>

        <div className="lg:col-span-12">
          <FavouriteGamesSection />
        </div>
      </div>

      <BookingHistoryBand
        totalSessionsCount={totalSessionsCount ?? 0}
        totalHoursPlayed={totalHoursPlayed ?? 0}
        historyHref={historyHref}
      />
    </main>
  );
}
