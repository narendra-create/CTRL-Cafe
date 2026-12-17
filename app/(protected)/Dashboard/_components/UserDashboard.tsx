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

/* -placeholder-value */
const PLACEHOLDER_UPCOMING_BOOKINGS: UserDashboardBookingItem[] = [
  {
    id: "mock-upcoming-1",
    startTime: new Date(Date.now() + 25 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 27 * 60 * 60 * 1000),
    playersCount: 3,
    bookingStatus: "confirmed",
    bookedStations: ["PS5-1", "PS5-2"],
  },
  {
    id: "mock-upcoming-2",
    startTime: new Date(Date.now() + 92 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 94 * 60 * 60 * 1000),
    playersCount: 3,
    bookingStatus: "confirmed",
    bookedStations: ["PC-4"],
  },
];

/* -placeholder-value */
const PLACEHOLDER_TOTAL_UPCOMING_COUNT = 4;

/* -placeholder-value */
const PLACEHOLDER_TOTAL_SESSIONS_COUNT = 18;

/* -placeholder-value */
const PLACEHOLDER_TOTAL_HOURS_PLAYED = 41;

/* Section: Main Component */
/* Function: UserDashboard */
export default function UserDashboard({
  /* -placeholder-value */
  fullName = PLACEHOLDER_FULL_NAME,
  /* -placeholder-value */
  rewardPoints = PLACEHOLDER_REWARD_POINTS,
  /* -placeholder-value */
  goalPoints = PLACEHOLDER_GOAL_POINTS,
  /* -placeholder-value */
  currentSession = PLACEHOLDER_CURRENT_SESSION,
  /* -placeholder-value */
  upcomingBookings = PLACEHOLDER_UPCOMING_BOOKINGS,
  /* -placeholder-value */
  totalUpcomingCount = PLACEHOLDER_TOTAL_UPCOMING_COUNT,
  /* -placeholder-value */
  totalSessionsCount = PLACEHOLDER_TOTAL_SESSIONS_COUNT,
  /* -placeholder-value */
  totalHoursPlayed = PLACEHOLDER_TOTAL_HOURS_PLAYED,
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
        rewardPoints={rewardPoints}
        goalPoints={goalPoints}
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
            upcomingBookings={upcomingBookings}
            totalUpcomingCount={totalUpcomingCount}
            allBookingsHref={allBookingsHref}
            ticketBaseHref={ticketBaseHref}
          />
        </div>

        <div className="lg:col-span-12">
          <FavouriteGamesSection />
        </div>
      </div>

      <BookingHistoryBand
        totalSessionsCount={totalSessionsCount}
        totalHoursPlayed={totalHoursPlayed}
        historyHref={historyHref}
      />
    </main>
  );
}