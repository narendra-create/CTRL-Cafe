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
}: shortDeviceCardProps) => {
  const DeviceIcon = DEVICE_ICON_MAP[deviceDetails.type] ?? Gamepad2;
  const stationsLabel =
    deviceDetails.stationsCount === 1 ? "station" : "stations";

  return (
    <motion.button
      type="button"
      aria-pressed={isSelected}
      whileTap={{ scale: 0.97 }}
      transition={{
        type: "spring",
        stiffness: 500,
        damping: 22,
      }}
      onClick={() => onClick(deviceDetails.id)}
      className={cn(
        "group/shortDeviceCard flex w-full min-w-56 items-center gap-3 rounded-2xl border p-3 text-left select-none cursor-pointer transition-colors duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:min-w-0 md:gap-3.5 md:p-3.5",
        isSelected
          ? "border-accent bg-accent/15 ring-1 ring-accent/40 hover:bg-accent/20"
          : "border-zinc-200 bg-white hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800",
      )}
    >
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-xl transition-colors duration-200 md:size-14",
          isSelected
            ? "bg-accent/25 text-zinc-900 dark:text-accent"
            : "bg-stone-100 text-zinc-700 group-hover/shortDeviceCard:bg-stone-200/70 dark:bg-zinc-800 dark:text-zinc-200 dark:group-hover/shortDeviceCard:bg-zinc-700/80",
        )}
      >
        <DeviceIcon className="size-6 stroke-2 md:size-7" aria-hidden="true" />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="w-full truncate font-heading text-base font-semibold leading-snug tracking-tight text-zinc-900 dark:text-zinc-100 md:text-lg">
          {deviceDetails.name}
        </span>
        <span className="font-sans text-sm font-medium text-zinc-500 dark:text-zinc-400 md:text-base">
          {deviceDetails.stationsCount} {stationsLabel}
        </span>
      </span>

      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200 md:size-7",
          isSelected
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
              <Check className="size-3.5 stroke-3 md:size-4" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
};

export default ShortDeviceCard;
