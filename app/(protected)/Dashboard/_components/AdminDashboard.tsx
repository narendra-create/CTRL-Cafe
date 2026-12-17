"use client";
import React from "react";
import {
  AdminDashboardHeader,
  BookedNextSection,
  ManagementLinksGrid,
  OngoingSessionsSection,
  ScanTicketCard,
  WalkInBookingForm,
  formatTodayHeading,
} from "@/app/_custom-components/ui-sections/Dashboard-Sections";
import { AdminDashboardProps } from "@/types/dashboardTypes";

/* Section: Main Component */
/* Function: AdminDashboard */
export default function AdminDashboard({
  upcomingBookings = [],
  devices = [],
  scanHref = "/admin/ScanTicket",
  quickLinks = [],
  ongoingSessions,
  onCreateWalkInBooking,
  onOfflineBooking,
  onCheckRedeemCode,
  onCheckSlots,
}: AdminDashboardProps) {
  const todayLabel = formatTodayHeading();

  return (
    <main className="mx-auto md:mt-10 w-full px-5 sm:px-6 md:w-9/10 md:px-0 2xl:w-[85vw] 2xl:px-0 pt-1 sm:pt-28 pb-12">
      <AdminDashboardHeader todayLabel={todayLabel} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Section: Left Column */}
        <div className="lg:col-span-5 grid gap-5">
          <ScanTicketCard href={scanHref} />
          <BookedNextSection bookings={upcomingBookings} />
          <ManagementLinksGrid links={quickLinks} />
          <OngoingSessionsSection sessions={ongoingSessions} />
        </div>

        {/* Section: Right Column */}
        <div className="lg:col-span-7">
          <WalkInBookingForm
            devices={devices}
            onCreateWalkInBooking={onCreateWalkInBooking}
            onOfflineBooking={onOfflineBooking}
            onCheckRedeemCode={onCheckRedeemCode}
            onCheckSlots={onCheckSlots}
          />
        </div>
      </div>
    </main>
  );
}