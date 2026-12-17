"use client";

import React from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Gamepad2,
  Joystick,
  Layers,
  Monitor,
  Pencil,
  PowerOff,
  RectangleGoggles,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEVICE_STATUS_META,
  DEVICE_TYPE_META,
  getDeviceStats,
} from "@/lib/utils/deviceHelpers";
import type {
  DeviceCategory,
  DeviceStatusKind,
  DeviceWithStations,
} from "@/types/deviceTypes";

/**
 * Renders the matching Lucide icon for a device category.
 */
export function DeviceCategoryIcon({
  type,
  className,
}: {
  type: DeviceCategory;
  className?: string;
}) {
  if (type === "pc") {
    return <Monitor className={className} aria-hidden="true" />;
  }
  if (type === "vr") {
    return <RectangleGoggles className={className} aria-hidden="true" />;
  }
  if (type === "arcade") {
    return <Joystick className={className} aria-hidden="true" />;
  }
  return <Gamepad2 className={className} aria-hidden="true" />;
}

/**
 * Renders a clear status pill with icon and color indicator for a device.
 */
export function DeviceStatusBadge({
  status,
  className,
}: {
  status: DeviceStatusKind;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs sm:text-sm font-bold whitespace-nowrap",
        status === "live" &&
          "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-300",
        status === "partly_live" &&
          "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-300",
        status === "off" &&
          "border-red-500/35 bg-red-500/15 text-red-700 dark:border-red-400/35 dark:bg-red-500/20 dark:text-red-300",
        status === "empty" &&
          "border-paper-line bg-paper-track text-paper-muted dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
        className,
      )}
    >
      {status === "live" && (
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === "partly_live" && (
        <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === "off" && (
        <PowerOff className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === "empty" && (
        <Layers className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{DEVICE_STATUS_META[status].label}</span>
    </span>
  );
}

export interface ManageDeviceCardProps {
  device: DeviceWithStations;
  isSelected: boolean;
  isConfirmingDelete?: boolean;
  onSelect: (deviceId: string) => void;
  onEdit: (device: DeviceWithStations) => void;
  onDelete: (device: DeviceWithStations) => void;
}

/**
 * Interactive card representing a gaming device and its live station status pips.
 */
export default function ManageDeviceCard({
  device,
  isSelected,
  isConfirmingDelete = false,
  onSelect,
  onEdit,
  onDelete,
}: ManageDeviceCardProps) {
  const { status, totalCount } = getDeviceStats(device);
  const typeMeta = DEVICE_TYPE_META[device.type] ?? DEVICE_TYPE_META.console;
  const hourlyRate = Number(device.hourlyRate) || 0;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-paper text-paper-foreground transition-all duration-150 dark:bg-zinc-900 dark:text-zinc-100",
        isSelected
          ? "border-accent ring-2 ring-accent/45 shadow-md"
          : "border-paper-foreground/15 hover:border-paper-foreground/35 dark:border-zinc-800 dark:hover:border-zinc-600",
      )}
    >
      {/* Full-card accessible selection trigger (kept sibling to tool buttons to avoid nested buttons) */}
      <button
        type="button"
        onClick={() => onSelect(device.id)}
        aria-pressed={isSelected}
        aria-label={`Manage stations of ${device.deviceName}`}
        className="absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />

      {/* Device Image Header */}
      <div className="relative aspect-4/3 w-full overflow-hidden border-b border-paper-line bg-white dark:border-zinc-800 dark:bg-zinc-100">
        <Image
          src={typeMeta.imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
          className={cn(
            "object-contain p-3 transition-all duration-200 group-hover:scale-105",
            status === "off" && "grayscale opacity-45",
          )}
        />

        {/* Top-left Status Badge */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
          <DeviceStatusBadge
            status={status}
            className="bg-paper/95 shadow-xs backdrop-blur-xs dark:bg-zinc-900/95"
          />
        </div>

        {/* Top-right Quick Action Buttons */}
        <div className="relative z-20 flex justify-end gap-1.5 p-2.5">
          <button
            type="button"
            onClick={() => onEdit(device)}
            aria-label={`Edit ${device.deviceName}`}
            className="grid size-9 cursor-pointer place-items-center rounded-xl border border-paper-line bg-paper/95 text-paper-foreground shadow-xs transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(device)}
            aria-label={
              isConfirmingDelete
                ? `Confirm delete ${device.deviceName}`
                : `Delete ${device.deviceName}`
            }
            className={cn(
              "inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive",
              isConfirmingDelete
                ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
                : "border-paper-line bg-paper/95 text-paper-muted hover:border-red-600 hover:bg-red-600 hover:text-white dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-300 dark:hover:border-red-500 dark:hover:bg-red-600 dark:hover:text-white",
            )}
          >
            {isConfirmingDelete ? (
              <>
                <X className="size-3.5" aria-hidden="true" />
                <span>Sure?</span>
              </>
            ) : (
              <Trash2 className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="pointer-events-none flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <h3 className="line-clamp-1 font-heading text-lg sm:text-xl font-extrabold tracking-tight">
            {device.deviceName}
          </h3>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm sm:text-base font-medium text-paper-muted dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <DeviceCategoryIcon
                type={device.type}
                className="size-4 shrink-0"
              />
              <span>
                {typeMeta.label} · {totalCount}{" "}
                {totalCount === 1 ? "station" : "stations"}
              </span>
            </span>
            <span className="font-mono text-sm sm:text-base font-bold text-paper-foreground tabular-nums dark:text-zinc-200">
              ₹{hourlyRate.toLocaleString("en-IN")}/hr
            </span>
          </div>
        </div>

        {/* Station Health Pips */}
        {totalCount > 0 ? (
          <div className="flex flex-wrap gap-1.5" aria-hidden="true">
            {device.game_stations.map((station) => (
              <span
                key={station.id}
                title={`${station.frontendLabel}: ${station.isActive ? "Bookable" : "Maintenance"}`}
                className={cn(
                  "h-2 w-6 rounded-full transition-colors",
                  station.isActive
                    ? "bg-emerald-500 dark:bg-emerald-400"
                    : "bg-amber-500 dark:bg-amber-400",
                )}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs sm:text-sm font-medium text-paper-muted dark:text-zinc-500">
            Add a station to start taking bookings
          </p>
        )}
      </div>
    </article>
  );
}
