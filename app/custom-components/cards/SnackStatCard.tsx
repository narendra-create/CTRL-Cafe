"use client";

import React from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  IndianRupee,
  Layers,
  Package,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SnackStatCardProps, SnackStatIconKey } from "@/types/foodTypes";

/**
 * Renders responsive Lucide icons that adapt conditionally between mobile and desktop devices.
 */
function StatCardIcon({
  iconKey,
  tone = "default",
}: {
  iconKey: SnackStatIconKey;
  tone?: SnackStatCardProps["tone"];
}) {
  const badgeClasses = cn(
    "grid size-11 sm:size-12 lg:size-14 shrink-0 place-items-center rounded-xl border transition-transform duration-200 group-hover:scale-105",
    tone === "accent" &&
      "border-accent-foreground/20 bg-accent-foreground/10 text-accent-foreground",
    tone === "success" &&
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    tone === "danger" &&
      "border-red-500/30 bg-red-500/15 text-red-700 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300",
    tone === "default" &&
      "border-paper-line bg-paper-track text-paper-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100",
  );

  return (
    <span className={badgeClasses} aria-hidden="true">
      {iconKey === "total" && (
        <>
          <Package className="size-5 md:hidden" strokeWidth={2.2} />
          <Layers className="hidden size-6 lg:size-7 md:block" strokeWidth={2} />
        </>
      )}
      {iconKey === "available" && (
        <>
          <Check className="size-5 md:hidden" strokeWidth={2.5} />
          <CheckCircle2
            className="hidden size-6 lg:size-7 md:block"
            strokeWidth={2}
          />
        </>
      )}
      {iconKey === "sold_out" && (
        <>
          <AlertCircle className="size-5 md:hidden" strokeWidth={2.2} />
          <TriangleAlert
            className="hidden size-6 lg:size-7 md:block"
            strokeWidth={2}
          />
        </>
      )}
      {iconKey === "avg_price" && (
        <>
          <IndianRupee className="size-5 md:hidden" strokeWidth={2.2} />
          <TrendingUp
            className="hidden size-6 lg:size-7 md:block"
            strokeWidth={2}
          />
        </>
      )}
    </span>
  );
}

/**
 * Summary KPI card for the admin snacks dashboard with optional click-to-filter support.
 */
export default function SnackStatCard({
  label,
  value,
  subtitle,
  iconKey,
  tone = "default",
  active = false,
  onClick,
}: SnackStatCardProps) {
  const containerClasses = cn(
    "group flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-4 sm:p-5 lg:p-6 text-left transition-all duration-150",
    tone === "accent"
      ? "border-accent-foreground bg-accent text-accent-foreground shadow-[0_5px_0_var(--accent-foreground)]"
      : "border-paper-foreground/20 bg-paper text-paper-foreground shadow-[0_5px_0_var(--paper-line)] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_5px_0_rgba(255,255,255,0.06)]",
    onClick &&
      "cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    active &&
      tone !== "accent" &&
      "border-accent ring-2 ring-accent/40 dark:border-accent",
  );

  const content = (
    <>
      <div className="min-w-0 flex-1">
        <span
          className={cn(
            "block text-sm sm:text-base lg:text-lg font-bold tracking-tight",
            tone === "accent"
              ? "text-accent-foreground/85"
              : "text-paper-muted dark:text-zinc-400",
          )}
        >
          {label}
        </span>
        <span className="mt-1 block font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight tabular-nums leading-none">
          {value}
        </span>
        <span
          className={cn(
            "mt-2 block truncate text-xs sm:text-sm lg:text-base font-medium",
            tone === "accent"
              ? "text-accent-foreground/80"
              : "text-paper-muted dark:text-zinc-400",
          )}
        >
          {subtitle}
        </span>
      </div>
      <StatCardIcon iconKey={iconKey} tone={tone} />
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={containerClasses}
      >
        {content}
      </button>
    );
  }

  return <article className={containerClasses}>{content}</article>;
}
