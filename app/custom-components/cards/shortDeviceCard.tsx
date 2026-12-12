"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Gamepad2,
  Joystick,
  Monitor,
  RectangleGoggles,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeviceType } from "@/types/bookingTypes";
import type { shortDeviceCardProps } from "@/types/deviceTypes";

const DEVICE_ICON_MAP: Record<DeviceType, LucideIcon> = {
  CONSOLE: Gamepad2,
  PC: Monitor,
  ARCADE: Joystick,
  VR: RectangleGoggles,
};

const ShortDeviceCard = ({
  isSelected,
  onClick,
  deviceDetails,
  disabled = false,
  action = "link",
}: shortDeviceCardProps) => {
  const DeviceIcon = DEVICE_ICON_MAP[deviceDetails.type] ?? Gamepad2;
  const hasInstalledGamesCount =
    deviceDetails.installedGamesCount !== undefined;
  const hasStationsCount = deviceDetails.stationsCount !== undefined;
  const count = hasStationsCount
    ? deviceDetails.stationsCount
    : deviceDetails.installedGamesCount;

  const countlabel = hasStationsCount
    ? deviceDetails.stationsCount === 1
      ? "Station"
      : "Stations"
    : deviceDetails.installedGamesCount === 1
      ? "Game"
      : "Games";

  return (
    <motion.button
      type="button"
      aria-pressed={isSelected}
      aria-disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{
        type: "spring",
        stiffness: 500,
        damping: 22,
      }}
      onClick={disabled ? undefined : () => onClick(deviceDetails.id)}
      className={cn(
        "group/shortDeviceCard flex w-full min-w-56 items-center gap-3 rounded-2xl border p-3 text-left select-none transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:min-w-0 md:gap-3.5 md:p-3.5",
        disabled
          ? "cursor-not-allowed border-zinc-300/70 bg-zinc-200/70 dark:border-zinc-800/70 dark:bg-zinc-950/50"
          : cn(
              "cursor-pointer",
              isSelected
                ? "border-accent bg-accent/15 ring-1 ring-accent/40 hover:bg-accent/20"
                : "border-zinc-200 bg-white hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800",
            ),
      )}
    >
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-xl transition-colors duration-200 md:size-14",
          disabled
            ? "grayscale opacity-50 bg-zinc-300/60 text-zinc-500 dark:bg-zinc-800/60 dark:text-zinc-500"
            : isSelected
              ? "bg-accent/25 text-zinc-900 dark:text-accent"
              : "bg-stone-100 text-zinc-700 group-hover/shortDeviceCard:bg-stone-200/70 dark:bg-zinc-800 dark:text-zinc-200 dark:group-hover/shortDeviceCard:bg-zinc-700/80",
        )}
      >
        <DeviceIcon className="size-6 stroke-2 md:size-7" aria-hidden="true" />
      </span>

      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-0.5",
          disabled && "grayscale opacity-50",
        )}
      >
        <span
          className={cn(
            "w-full truncate font-heading text-base font-semibold leading-snug tracking-tight md:text-lg",
            disabled
              ? "text-zinc-600 dark:text-zinc-400"
              : "text-zinc-900 dark:text-zinc-100",
          )}
        >
          {deviceDetails.name}
        </span>
        {(hasInstalledGamesCount || hasStationsCount) && (
          <span
            className={cn(
              "font-sans text-sm font-medium md:text-base",
              disabled
                ? "text-zinc-500 dark:text-zinc-500"
                : "text-zinc-500 dark:text-zinc-400",
            )}
          >
            {count}&nbsp;
            {countlabel}
          </span>
        )}
      </span>

      {disabled && action === "link" ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          <span
            className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
            aria-hidden="true"
          />
          Linked
        </span>
      ) : (
        disabled && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-500/35 bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-red-700 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300">
            <span
              className="size-1.5 rounded-full bg-red-500 dark:bg-red-400"
              aria-hidden="true"
            />
            Not Linked
          </span>
        )
      )}

      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200 md:size-7",
          disabled
            ? isSelected
              ? "grayscale opacity-50 border-zinc-400 bg-zinc-300 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-500"
              : "grayscale opacity-50 border-zinc-300/60 bg-transparent dark:border-zinc-800"
            : isSelected
              ? "border-accent bg-accent text-accent-foreground"
              : "border-zinc-300 bg-transparent dark:border-zinc-600",
        )}
      >
        <AnimatePresence initial={false}>
          {isSelected && (
            <motion.span
              key="selected-check"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="grid place-items-center"
            >
              <Check
                className="size-3.5 stroke-3 md:size-4"
                aria-hidden="true"
              />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
};

export default ShortDeviceCard;
