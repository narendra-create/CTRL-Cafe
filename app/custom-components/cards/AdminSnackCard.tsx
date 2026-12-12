"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Ban,
  CheckCircle2,
  ChefHat,
  Cookie,
  CupSoda,
  IceCreamCone,
  Pencil,
  SquarePen,
  Trash2,
  User,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminSnackCardProps, FoodCategory } from "@/types/foodTypes";

const CATEGORY_META: Record<
  FoodCategory,
  { label: string; badgeClass: string }
> = {
  snacks: {
    label: "Snacks",
    badgeClass:
      "border-amber-500/35 bg-amber-500/15 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200",
  },
  food: {
    label: "Food",
    badgeClass:
      "border-orange-500/35 bg-orange-500/15 text-orange-800 dark:border-orange-400/30 dark:bg-orange-400/15 dark:text-orange-200",
  },
  beverage: {
    label: "Beverage",
    badgeClass:
      "border-sky-500/35 bg-sky-500/15 text-sky-800 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-200",
  },
  dessert: {
    label: "Dessert",
    badgeClass:
      "border-pink-500/35 bg-pink-500/15 text-pink-800 dark:border-pink-400/30 dark:bg-pink-400/15 dark:text-pink-200",
  },
};

function CategoryIcon({
  category,
  className,
}: {
  category: FoodCategory;
  className?: string;
}) {
  if (category === "snacks") {
    return <Cookie className={className} aria-hidden="true" />;
  }
  if (category === "beverage") {
    return <CupSoda className={className} aria-hidden="true" />;
  }
  if (category === "dessert") {
    return <IceCreamCone className={className} aria-hidden="true" />;
  }
  return <UtensilsCrossed className={className} aria-hidden="true" />;
}

function isConfiguredNextImageUrl(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === "images.pexels.com" ||
      parsed.hostname === "res.cloudinary.com" ||
      parsed.hostname === "media.rawg.io" ||
      parsed.hostname === "lh3.googleusercontent.com" ||
      parsed.hostname === "www.pexels.com"
    );
  } catch {
    return false;
  }
}

/**
 * Displays the snack thumbnail or a clean culinary Lucide fallback when missing/broken.
 */
function SnackThumbnail({
  imageUrl,
  name,
  isAvailable,
  className,
  sizes,
}: {
  imageUrl: string | null;
  name: string;
  isAvailable: boolean;
  className: string;
  sizes: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasValidImage = Boolean(
    imageUrl && imageUrl.trim() && failedUrl !== imageUrl,
  );

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-paper-line/70 bg-paper-track dark:border-zinc-700/80 dark:bg-zinc-800",
        !isAvailable && "opacity-55 grayscale",
        className,
      )}
    >
      {hasValidImage && imageUrl ? (
        isConfiguredNextImageUrl(imageUrl) ? (
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes={sizes}
            onError={() => setFailedUrl(imageUrl)}
            className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={name}
            onError={() => setFailedUrl(imageUrl)}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
        )
      ) : (
        <div
          className="grid h-full w-full place-items-center text-paper-muted dark:text-zinc-500"
          aria-hidden="true"
        >
          {/* Conditional Lucide icon according to device size */}
          <UtensilsCrossed className="size-6 md:hidden" strokeWidth={1.8} />
          <ChefHat className="hidden size-8 md:block" strokeWidth={1.8} />
        </div>
      )}
    </div>
  );
}

/**
 * Accessible availability toggle switch matching the CTRL-CAFE tactile design.
 */
function AvailabilitySwitch({
  id,
  name,
  checked,
  onChange,
}: {
  id: string;
  name: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <label
        htmlFor={`avail-${id}`}
        className="relative inline-flex cursor-pointer items-center"
      >
        <input
          id={`avail-${id}`}
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-label={`Mark ${name} as ${checked ? "sold out" : "available"}`}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "relative h-6 w-10 rounded-full border-2 transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
            "after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:transition-transform after:duration-200",
            checked
              ? "border-emerald-700 bg-emerald-600 after:translate-x-4 after:bg-white dark:border-emerald-400 dark:bg-emerald-500"
              : "border-paper-foreground/60 bg-paper-track after:bg-paper-foreground dark:border-zinc-500 dark:bg-zinc-800 dark:after:bg-zinc-200",
          )}
        />
      </label>
      <span
        className={cn(
          "inline-flex items-center gap-1.5 text-sm sm:text-base font-bold whitespace-nowrap",
          checked
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-red-700 dark:text-red-400",
        )}
      >
        {checked ? (
          <>
            <CheckCircle2
              className="hidden size-4 lg:inline-block"
              aria-hidden="true"
            />
            <span>Available</span>
          </>
        ) : (
          <>
            <Ban
              className="hidden size-4 lg:inline-block"
              aria-hidden="true"
            />
            <span>Sold out</span>
          </>
        )}
      </span>
    </div>
  );
}

/**
 * Reusable admin snack item card aligned with the food_items schema, supporting list and grid modes.
 */
export default function AdminSnackCard({
  item,
  viewMode = "list",
  isConfirmingDelete = false,
  onToggleAvailability,
  onEdit,
  onRequestDelete,
}: AdminSnackCardProps) {
  const categoryMeta = CATEGORY_META[item.category];
  const numericPrice = Number(item.price) || 0;
  const formattedPrice = `₹${numericPrice.toLocaleString("en-IN")}`;
  const descriptionText = item.description?.trim() || null;

  const soldOutStripeStyle = !item.isAvailable
    ? {
        backgroundImage:
          "repeating-linear-gradient(135deg, transparent 0 10px, color-mix(in srgb, var(--muted-foreground) 12%, transparent) 10px 11px)",
      }
    : undefined;

  if (viewMode === "grid") {
    return (
      <article
        style={soldOutStripeStyle}
        className={cn(
          "group flex flex-col justify-between rounded-2xl border-2 p-4 sm:p-5 transition-colors duration-150",
          item.isAvailable
            ? "border-paper-foreground/15 bg-paper text-paper-foreground hover:border-paper-foreground/35 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700"
            : "border-paper-line bg-paper-track/70 text-paper-foreground dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300",
        )}
      >
        <div>
          <div className="relative">
            <SnackThumbnail
              imageUrl={item.imageUrl}
              name={item.name}
              isAvailable={item.isAvailable}
              className="aspect-16/10 w-full"
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
            <span
              className={cn(
                "absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs sm:text-sm font-bold backdrop-blur-sm",
                categoryMeta.badgeClass,
              )}
            >
              <CategoryIcon
                category={item.category}
                className="size-3.5 sm:size-4"
              />
              <span>{categoryMeta.label}</span>
            </span>
            <span className="absolute top-2.5 right-2.5 rounded-full bg-black/75 px-3 py-1 font-mono text-sm sm:text-base font-bold text-white backdrop-blur-sm tabular-nums">
              {formattedPrice}
            </span>
          </div>

          <div className="mt-4 flex items-start justify-between gap-2">
            <h3
              className={cn(
                "font-heading text-xl sm:text-2xl font-extrabold leading-snug tracking-tight",
                !item.isAvailable &&
                  "text-paper-muted line-through dark:text-zinc-400",
              )}
            >
              {item.name}
            </h3>
          </div>

          {descriptionText && (
            <p className="mt-1.5 line-clamp-2 text-sm sm:text-base leading-relaxed text-paper-muted dark:text-zinc-400">
              {descriptionText}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-paper-muted dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-paper-line/80 bg-paper-track/70 px-2.5 py-1 dark:border-zinc-700 dark:bg-zinc-800">
              <User className="size-3.5 md:hidden" aria-hidden="true" />
              <Users
                className="hidden size-4 md:inline-block"
                aria-hidden="true"
              />
              <span>Serves {item.serves}</span>
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-paper-line/70 pt-4 dark:border-zinc-800">
          <AvailabilitySwitch
            id={`grid-${item.id}`}
            name={item.name}
            checked={item.isAvailable}
            onChange={(next) => onToggleAvailability(item.id, next)}
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(item)}
              aria-label={`Edit ${item.name}`}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-paper-foreground/30 bg-transparent px-3 py-1.5 text-sm font-bold transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-zinc-700 dark:hover:border-accent"
            >
              <Pencil className="size-4 md:hidden" aria-hidden="true" />
              <SquarePen
                className="hidden size-4 md:inline-block"
                aria-hidden="true"
              />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(item.id)}
              aria-label={
                isConfirmingDelete
                  ? `Confirm delete ${item.name}`
                  : `Delete ${item.name}`
              }
              className={cn(
                "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive",
                isConfirmingDelete
                  ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
                  : "border-transparent text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-white dark:text-red-400 dark:hover:text-white",
              )}
            >
              {isConfirmingDelete ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
              <span>{isConfirmingDelete ? "Sure?" : "Delete"}</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      style={soldOutStripeStyle}
      className={cn(
        "group grid grid-cols-[76px_1fr_auto] items-center gap-x-3.5 gap-y-3 border-t border-paper-line/80 px-4 py-4 transition-colors sm:px-6 md:grid-cols-[92px_minmax(200px,1.3fr)_80px_96px_172px_184px] md:gap-4 xl:grid-cols-[96px_minmax(240px,1.35fr)_minmax(220px,1.65fr)_84px_100px_184px_196px] xl:gap-5 xl:px-7 dark:border-zinc-800",
        item.isAvailable
          ? "hover:bg-paper-track/60 dark:hover:bg-zinc-800/55"
          : "bg-paper-track/45 dark:bg-zinc-950/40",
      )}
    >
      {/* Thumbnail */}
      <SnackThumbnail
        imageUrl={item.imageUrl}
        name={item.name}
        isAvailable={item.isAvailable}
        className="h-16 w-19 sm:h-17 sm:w-23 xl:h-18 xl:w-24"
        sizes="(max-width: 768px) 76px, 96px"
      />

      {/* Name + Category Badge + Mobile/Tablet Description */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={cn(
              "font-heading text-lg sm:text-xl font-extrabold tracking-tight leading-snug",
              item.isAvailable
                ? "text-paper-foreground dark:text-zinc-100"
                : "text-paper-muted line-through dark:text-zinc-400",
            )}
          >
            {item.name}
          </h3>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs sm:text-sm font-bold",
              categoryMeta.badgeClass,
            )}
          >
            <CategoryIcon category={item.category} className="size-3.5" />
            <span>{categoryMeta.label}</span>
          </span>
        </div>

        {/* Tablet & Mobile description (omitted cleanly when null) */}
        {descriptionText && (
          <p className="mt-1 line-clamp-2 text-sm sm:text-base leading-relaxed text-paper-muted xl:hidden dark:text-zinc-400">
            {descriptionText}
          </p>
        )}

        {/* Mobile inline serves */}
        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs sm:text-sm font-semibold text-paper-muted md:hidden dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <User className="size-3.5" aria-hidden="true" />
            <span>Serves {item.serves}</span>
          </span>
        </div>
      </div>

      {/* Desktop dedicated description column */}
      <div className="hidden min-w-0 text-base leading-relaxed text-paper-muted xl:block dark:text-zinc-400">
        {descriptionText ? (
          <p className="line-clamp-2">{descriptionText}</p>
        ) : (
          <span className="text-paper-muted/60 dark:text-zinc-600">
            —<span className="sr-only">No description</span>
          </span>
        )}
      </div>

      {/* Serves */}
      <div className="hidden items-center justify-end gap-1.5 text-base lg:text-lg font-semibold text-paper-muted tabular-nums md:flex dark:text-zinc-400">
        <Users className="size-4 shrink-0" aria-hidden="true" />
        <span>{item.serves}</span>
      </div>

      {/* Price */}
      <div
        className={cn(
          "self-start md:self-center text-right font-heading text-lg sm:text-xl lg:text-2xl font-extrabold tabular-nums",
          item.isAvailable
            ? "text-paper-foreground dark:text-zinc-100"
            : "text-paper-muted dark:text-zinc-500",
        )}
      >
        {formattedPrice}
      </div>

      {/* Availability Toggle */}
      <div className="col-span-2 md:col-span-1 md:pl-5 xl:pl-7">
        <AvailabilitySwitch
          id={`row-${item.id}`}
          name={item.name}
          checked={item.isAvailable}
          onChange={(next) => onToggleAvailability(item.id, next)}
        />
      </div>

      {/* Actions */}
      <div className="col-span-1 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onEdit(item)}
          aria-label={`Edit ${item.name}`}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-paper-foreground/30 bg-transparent px-3 py-2 text-sm lg:text-base font-bold transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-zinc-700 dark:hover:border-accent"
        >
          <Pencil className="size-4 md:hidden" aria-hidden="true" />
          <SquarePen
            className="hidden size-4 md:inline-block"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Edit</span>
        </button>

        <button
          type="button"
          onClick={() => onRequestDelete(item.id)}
          aria-label={
            isConfirmingDelete
              ? `Confirm delete ${item.name}`
              : `Delete ${item.name}`
          }
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-sm lg:text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive",
            isConfirmingDelete
              ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
              : "border-transparent text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-white dark:text-red-400 dark:hover:text-white",
          )}
        >
          {isConfirmingDelete ? (
            <X className="size-4" aria-hidden="true" />
          ) : (
            <Trash2 className="size-4" aria-hidden="true" />
          )}
          <span className={cn(!isConfirmingDelete && "hidden sm:inline")}>
            {isConfirmingDelete ? "Sure?" : "Delete"}
          </span>
        </button>
      </div>
    </article>
  );
}
