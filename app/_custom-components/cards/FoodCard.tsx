"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  Ban,
  CheckCircle2,
  Cookie,
  CupSoda,
  IceCreamCone,
  Minus,
  Plus,
  Trash2,
  User,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { FoodCategory } from "@/types/foodTypes";

export interface FoodCardProps {
  id: string | number;
  name: string;
  imageUrl?: string | null;
  price: number | string;
  serves: number | string;
  description?: string | null;
  category?: FoodCategory;
  isAvailable?: boolean;
  addButton?: boolean;
  quantity?: number;
  onAdd?: (id: string | number, quantity: number) => void;
  adminControls?: boolean;
  isConfirmingDelete?: boolean;
  onToggleAvailability?: (id: string | number, nextAvailable: boolean) => void;
  onDelete?: (id: string | number) => void;
  className?: string;
  loadingMode?: "eager" | "lazy";
}

const CATEGORY_META: Record<
  FoodCategory,
  { label: string; badgeClass: string }
> = {
  snacks: {
    label: "Snacks",
    badgeClass:
      "border-amber-500/40 bg-amber-500/85 text-zinc-950 dark:border-amber-400/35 dark:bg-amber-400/90 dark:text-zinc-950",
  },
  food: {
    label: "Food",
    badgeClass:
      "border-orange-500/40 bg-orange-500/85 text-white dark:border-orange-400/35 dark:bg-orange-500/90 dark:text-white",
  },
  beverage: {
    label: "Beverage",
    badgeClass:
      "border-sky-500/40 bg-sky-500/85 text-white dark:border-sky-400/35 dark:bg-sky-500/90 dark:text-white",
  },
  dessert: {
    label: "Dessert",
    badgeClass:
      "border-pink-500/40 bg-pink-500/85 text-white dark:border-pink-400/35 dark:bg-pink-500/90 dark:text-white",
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

const FoodCard = ({
  id,
  name,
  imageUrl,
  price,
  serves,
  description,
  category,
  isAvailable = true,
  addButton = false,
  quantity,
  onAdd,
  adminControls = false,
  isConfirmingDelete = false,
  onToggleAvailability,
  onDelete,
  className = "",
  loadingMode = "lazy",
}: FoodCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [canClamp, setCanClamp] = useState(() =>
    Boolean(description && description.length > 60),
  );
  const [internalQty, setInternalQty] = useState(0);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  const currentQty = quantity !== undefined ? quantity : internalQty;
  const hasAdminControls =
    adminControls || Boolean(onToggleAvailability || onDelete);
  const available = isAvailable !== false;

  useEffect(() => {
    if (isExpanded) return;
    const element = textRef.current;
    if (!element) return;

    const checkOverflow = () => {
      setCanClamp(element.scrollHeight > element.clientHeight);
    };

    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    return () => window.removeEventListener("resize", checkOverflow);
  }, [description, isExpanded]);

  const updateQuantity = (newQty: number) => {
    if (quantity === undefined) {
      setInternalQty(newQty);
    }
    onAdd?.(id, newQty);
  };

  const handleAddInitial = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateQuantity(1);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateQuantity(currentQty + 1);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextQty = Math.max(0, currentQty - 1);
    updateQuantity(nextQty);
  };

  const formattedPrice =
    typeof price === "number"
      ? `₹${price.toLocaleString("en-IN")}`
      : typeof price === "string" && price.startsWith("₹")
        ? price
        : `₹${price}`;

  const formattedServing =
    typeof serves === "number" ? `Serves ${serves}` : serves;

  const trimmedImage = imageUrl?.trim() || null;
  const resolvedImageSrc =
    trimmedImage && failedUrl !== trimmedImage
      ? trimmedImage
      : "/food-card-placeholder.webp";

  const soldOutStripeStyle =
    hasAdminControls && !available
      ? {
          backgroundImage:
            "repeating-linear-gradient(135deg, transparent 0 10px, color-mix(in srgb, var(--muted-foreground) 12%, transparent) 10px 11px)",
        }
      : undefined;

  const categoryMeta = category ? CATEGORY_META[category] : null;

  return (
    /* Card Container */
    <article
      style={soldOutStripeStyle}
      className={cn(
        "group flex w-full flex-col justify-between rounded-xl border p-3 transition-all duration-200 ease-out md:rounded-2xl md:p-4 2xl:rounded-3xl 2xl:p-5",
        available
          ? "border-zinc-200 bg-white hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
          : "border-zinc-300 bg-zinc-100/80 dark:border-zinc-800 dark:bg-zinc-900/60",
        className,
      )}
    >
      {/* Top Section */}
      <div className="flex flex-col gap-2.5 md:gap-3 2xl:gap-4">
        {/* Image Section */}
        <div
          className={cn(
            "relative h-40 w-full overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900 md:h-48 md:rounded-xl 2xl:h-56 2xl:rounded-2xl",
            !available && "opacity-55 grayscale",
          )}
        >
          {isConfiguredNextImageUrl(resolvedImageSrc) ? (
            <Image
              src={resolvedImageSrc}
              alt={name}
              loading={loadingMode}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1536px) 50vw, 33vw"
              onError={() => {
                if (trimmedImage) setFailedUrl(trimmedImage);
              }}
              className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedImageSrc}
              alt={name}
              loading={loadingMode}
              onError={() => {
                if (trimmedImage) setFailedUrl(trimmedImage);
              }}
              className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
            />
          )}

          {/* Serving Badge with conditional mobile/desktop Lucide icons */}
          <div className="absolute top-2 left-2 flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 font-mono text-xs font-semibold text-white backdrop-blur-xs md:top-2.5 md:left-2.5 md:text-xs 2xl:top-3 2xl:left-3 2xl:text-sm">
            <User className="size-3 md:hidden" aria-hidden="true" />
            <Users
              className="hidden size-3.5 md:block 2xl:size-4"
              aria-hidden="true"
            />
            <span>{formattedServing}</span>
          </div>

          {/* Optional Category Badge (shown when category prop is provided) */}
          {category && categoryMeta && (
            <div
              className={cn(
                "absolute top-2 right-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold backdrop-blur-xs md:top-2.5 md:right-2.5 md:text-sm 2xl:top-3 2xl:right-3",
                categoryMeta.badgeClass,
              )}
            >
              <CategoryIcon
                category={category}
                className="size-3.5 md:size-4"
              />
              <span>{categoryMeta.label}</span>
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="flex flex-col gap-1 md:gap-1.5 2xl:gap-2">
          {/* Title Section */}
          <h3
            className={cn(
              "font-heading text-base font-bold line-clamp-1 md:text-lg lg:text-xl 2xl:text-2xl",
              available
                ? "text-zinc-900 dark:text-zinc-100"
                : "text-zinc-500 line-through dark:text-zinc-400",
            )}
          >
            {name}
          </h3>

          {/* Description Section */}
          {description && (
            <div className="flex flex-col items-start gap-1">
              <p
                ref={textRef}
                className={`font-sans text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 md:text-sm md:leading-relaxed 2xl:text-base 2xl:leading-relaxed ${
                  isExpanded
                    ? ""
                    : "line-clamp-2 md:line-clamp-2 2xl:line-clamp-3"
                }`}
              >
                {description}
              </p>
              {canClamp && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded((prev) => !prev);
                  }}
                  className="cursor-pointer font-sans text-xs font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-600 dark:text-zinc-200 dark:hover:text-zinc-400 md:text-xs 2xl:text-sm"
                >
                  {isExpanded ? "less" : "more"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer Section */}
      <div className="mt-3 flex flex-col gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800/80 md:mt-4 md:pt-3.5 2xl:mt-5 2xl:pt-4">
        <div className="flex items-center justify-between gap-2">
          {/* Price Section */}
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "font-heading text-lg font-extrabold tabular-nums md:text-xl 2xl:text-2xl",
                available
                  ? "text-zinc-900 dark:text-zinc-50"
                  : "text-zinc-500 dark:text-zinc-500",
              )}
            >
              {formattedPrice}
            </span>
          </div>

          {/* Customer Add/Quantity Controls */}
          {addButton && (
            <div>
              {currentQty === 0 ? (
                <button
                  type="button"
                  onClick={handleAddInitial}
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 font-sans text-xs font-medium text-white transition-all duration-200 hover:bg-zinc-800 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 md:px-3.5 md:py-2 md:text-sm 2xl:px-4 2xl:py-1.5 2xl:text-sm"
                >
                  <span>Add</span>
                  <Plus className="size-3.5 md:size-4 2xl:size-4" />
                </button>
              ) : (
                <div className="flex items-center rounded-lg bg-zinc-900 px-1 py-0.75 text-white dark:bg-zinc-100 dark:text-zinc-900 md:px-1.5 md:py-1 2xl:px-2 2xl:py-1">
                  <button
                    type="button"
                    onClick={handleDecrement}
                    className="flex cursor-pointer items-center justify-center rounded-md p-1 transition-all hover:bg-zinc-800 active:scale-90 dark:hover:bg-zinc-200"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="size-3.5 md:size-4 2xl:size-4" />
                  </button>
                  <span className="min-w-6 px-1 text-center font-mono text-xs font-bold md:text-sm 2xl:text-base">
                    {currentQty}
                  </span>
                  <button
                    type="button"
                    onClick={handleIncrement}
                    className="flex cursor-pointer items-center justify-center rounded-md p-1 transition-all hover:bg-zinc-800 active:scale-90 dark:hover:bg-zinc-200"
                    aria-label="Increase quantity"
                  >
                    <Plus className="size-3.5 md:size-4 2xl:size-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Optional Admin Availability Toggle */}
          {hasAdminControls && onToggleAvailability && (
            <div className="flex items-center gap-2">
              <label
                htmlFor={`food-avail-${id}`}
                className="relative inline-flex cursor-pointer items-center"
              >
                <input
                  id={`food-avail-${id}`}
                  type="checkbox"
                  role="switch"
                  checked={available}
                  onChange={(e) => onToggleAvailability(id, e.target.checked)}
                  aria-label={`Mark ${name} as ${available ? "sold out" : "available"}`}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative h-6 w-10 rounded-full border-2 transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                    "after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:transition-transform after:duration-200",
                    available
                      ? "border-emerald-700 bg-emerald-600 after:translate-x-4 after:bg-white dark:border-emerald-400 dark:bg-emerald-500"
                      : "border-zinc-500 bg-zinc-200 after:bg-zinc-700 dark:border-zinc-500 dark:bg-zinc-800 dark:after:bg-zinc-200",
                  )}
                />
              </label>
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-sm font-bold whitespace-nowrap",
                  available
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-red-700 dark:text-red-400",
                )}
              >
                {available ? (
                  <>
                    <CheckCircle2
                      className="hidden size-4 md:inline-block"
                      aria-hidden="true"
                    />
                    <span>Available</span>
                  </>
                ) : (
                  <>
                    <Ban
                      className="hidden size-4 md:inline-block"
                      aria-hidden="true"
                    />
                    <span>Sold out</span>
                  </>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Optional Admin Delete Row */}
        {hasAdminControls && onDelete && (
          <div className="flex items-center justify-end border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
            <button
              type="button"
              onClick={() => onDelete(id)}
              aria-label={
                isConfirmingDelete
                  ? `Confirm delete ${name}`
                  : `Delete ${name}`
              }
              className={cn(
                "inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive",
                isConfirmingDelete
                  ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
                  : "border-red-500/30 bg-red-500/5 text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-white dark:border-red-500/30 dark:text-red-400 dark:hover:text-white",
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
        )}
      </div>
    </article>
  );
};

export default FoodCard;
