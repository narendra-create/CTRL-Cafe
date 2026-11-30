"use client";

import React from "react";
import {
  AdminDashboardHeader,
  BookedNextSection,
  ManagementLinksGrid,
  ScanTicketCard,
  WalkInBookingForm,
  formatTodayHeading,
} from "@/app/custom-components/ui-sections/Dashboard-Sections";
import {
  AdminDashboardProps,
  AdminQuickLinkItem,
  UpcomingBookingItem,
} from "@/types/dashboardTypes";
import { DeviceWithStations } from "@/types/deviceTypes";

/* Section: Mock Data */
// -placeholder-value
const DEFAULT_SCAN_HREF = "/admin/ScanTicket";

// -placeholder-value
const DEFAULT_QUICK_LINKS: AdminQuickLinkItem[] = [
  {
    id: "devices",
    title: "Manage devices",
    description: "Add or edit stations",
    href: "/admin/devices",
  },
  {
    id: "snacks",
    title: "Manage snacks",
    description: "Menu and stock",
    href: "/admin/snacks",
  },
  {
    id: "games",
    title: "Manage games",
    description: "Game library",
    href: "/admin/games",
  },
];

// -placeholder-value
const DEFAULT_UPCOMING_BOOKINGS: UpcomingBookingItem[] = [
  {
    id: "mock-booking-1",
    guestName: "Rohan Sahu",
    stationLabels: ["PS5 Station 1", "PS5 Station 2"],
    startTime: "2026-11-30T16:00:00+05:30",
    endTime: "2026-11-30T18:00:00+05:30",
  },
  {
    id: "mock-booking-2",
    guestName: "Ananya Tiwari",
    stationLabels: ["VR #1"],
    startTime: "2026-11-30T17:00:00+05:30",
    endTime: "2026-11-30T20:00:00+05:30",
  },
  {
    id: "mock-booking-3",
    guestName: "Kunal Verma",
    stationLabels: ["PC #1", "PC #2", "PC #3"],
    startTime: "2026-11-30T18:00:00+05:30",
    endTime: "2026-11-30T20:00:00+05:30",
  },
];

// -placeholder-value
const DEFAULT_DEVICES: DeviceWithStations[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    deviceName: "PlayStation 5",
    type: "console",
    maxPlayers: 4,
    hourlyRate: "150.00",
    extraConsolePrice: "50.00",
    supportsFiltering: false,
    game_stations: [
      {
        id: "10000000-0000-4000-8000-000000000001",
        deviceId: "00000000-0000-4000-8000-000000000001",
        frontendLabel: "Station 1",
        stationLabel: "PS5 - Station #1",
        isActive: true,
        isBooked: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000002",
        deviceId: "00000000-0000-4000-8000-000000000001",
        frontendLabel: "Station 2",
        stationLabel: "PS5 - Station #2",
        isActive: true,
        isBooked: false,
      },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    deviceName: "PS5 Pro VIP",
    type: "console",
    maxPlayers: 4,
    hourlyRate: "200.00",
    extraConsolePrice: "60.00",
    supportsFiltering: false,
    game_stations: [
      {
        id: "10000000-0000-4000-8000-000000000003",
        deviceId: "00000000-0000-4000-8000-000000000002",
        frontendLabel: "VIP Station 1",
        stationLabel: "PS5P - Station #1",
        isActive: true,
        isBooked: false,
      },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    deviceName: "Xbox Series X",
    type: "console",
    maxPlayers: 4,
    hourlyRate: "150.00",
    extraConsolePrice: "50.00",
    supportsFiltering: false,
    game_stations: [
      {
        id: "10000000-0000-4000-8000-000000000004",
        deviceId: "00000000-0000-4000-8000-000000000003",
        frontendLabel: "Station 1",
        stationLabel: "XSX - Station #1",
        isActive: true,
        isBooked: false,
      },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    deviceName: "Gaming PC",
    type: "pc",
    maxPlayers: 1,
    hourlyRate: "100.00",
    extraConsolePrice: "0.00",
    supportsFiltering: false,
    game_stations: [
      {
        id: "10000000-0000-4000-8000-000000000005",
        deviceId: "00000000-0000-4000-8000-000000000004",
        frontendLabel: "#1",
        stationLabel: "PC - Station #1",
        isActive: true,
        isBooked: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000006",
        deviceId: "00000000-0000-4000-8000-000000000004",
        frontendLabel: "#2",
        stationLabel: "PC - Station #2",
        isActive: true,
        isBooked: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000007",
        deviceId: "00000000-0000-4000-8000-000000000004",
        frontendLabel: "#3",
        stationLabel: "PC - Station #3",
        isActive: true,
        isBooked: false,
      },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000005",
    deviceName: "Meta Quest 3",
    type: "vr",
    maxPlayers: 2,
    hourlyRate: "250.00",
    extraConsolePrice: "0.00",
    supportsFiltering: false,
    game_stations: [
      {
        id: "10000000-0000-4000-8000-000000000008",
        deviceId: "00000000-0000-4000-8000-000000000005",
        frontendLabel: "VR #1",
        stationLabel: "MQ3 - Station #1",
        isActive: true,
        isBooked: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000009",
        deviceId: "00000000-0000-4000-8000-000000000005",
        frontendLabel: "VR #2",
        stationLabel: "MQ3 - Station #2",
        isActive: true,
        isBooked: false,
      },
    ],
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    deviceName: "Arcade Rig",
    type: "arcade",
    maxPlayers: 2,
    hourlyRate: "120.00",
    extraConsolePrice: "0.00",
    supportsFiltering: false,
    game_stations: [
      {
        id: "10000000-0000-4000-8000-000000000010",
        deviceId: "00000000-0000-4000-8000-000000000006",
        frontendLabel: "Racing Rig #1",
        stationLabel: "AR - Station #1",
        isActive: true,
        isBooked: false,
      },
      {
        id: "10000000-0000-4000-8000-000000000011",
        deviceId: "00000000-0000-4000-8000-000000000006",
        frontendLabel: "Cabinet #1",
        stationLabel: "AR - Station #2",
        isActive: true,
        isBooked: false,
      },
    ],
  },
];

/* Section: Main Component */
/* Function: AdminDashboard */
export default function AdminDashboard({
  // -placeholder-value
  upcomingBookings = DEFAULT_UPCOMING_BOOKINGS,
  // -placeholder-value
  devices = DEFAULT_DEVICES,
  // -placeholder-value
  scanHref = DEFAULT_SCAN_HREF,
  // -placeholder-value
  quickLinks = DEFAULT_QUICK_LINKS,
  onCreateWalkInBooking,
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
        </div>

        {/* Section: Right Column */}
        <div className="lg:col-span-7">
          <WalkInBookingForm
            devices={devices}
            onCreateWalkInBooking={onCreateWalkInBooking}
          />
        </div>
      </div>
    </main>
  );
}