"use client";

import React from "react";
import {
  CheckCircle2,
  Cookie,
  CupSoda,
  Download,
  IceCreamCone,
  ImageOff,
  IndianRupee,
  PackageCheck,
  RefreshCw,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  FoodCategory,
  FoodItemSelect,
  SnackCategoryFilter,
} from "@/types/foodTypes";

interface AdminSnacksInsightsProps {
  items: FoodItemSelect[];
  activeCategory: SnackCategoryFilter;
  onSelectCategory: (category: SnackCategoryFilter) => void;
  onRestockItem: (id: string) => void;
  onRestockAll: () => void;
  onExportCsv: () => void;
}

const CATEGORIES_ORDER: Array<{ key: FoodCategory; label: string }> = [
  { key: "snacks", label: "Snacks" },
  { key: "food", label: "Food" },
  { key: "beverage", label: "Beverage" },
  { key: "dessert", label: "Dessert" },
];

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

/**
 * Desktop-friendly admin insight cards derived strictly from food_items schema fields.
 */
export default function AdminSnacksInsights({
  items,
  activeCategory,
  onSelectCategory,
  onRestockItem,
  onRestockAll,
  onExportCsv,
}: AdminSnacksInsightsProps) {
  const soldOutItems = items.filter((item) => !item.isAvailable);
  const totalCount = Math.max(items.length, 1);

  const sortedByPrice = [...items].sort(
    (a, b) => (Number(b.price) || 0) - (Number(a.price) || 0),
  );
  const highestPriced = sortedByPrice[0] ?? null;
  const lowestPriced = sortedByPrice[sortedByPrice.length - 1] ?? null;
  const sharingItemsCount = items.filter((i) => i.serves > 1).length;
  const missingImagesCount = items.filter((i) => !i.imageUrl?.trim()).length;
  const missingDescCount = items.filter((i) => !i.description?.trim()).length;

  return (
    <section
      aria-labelledby="admin-insights-heading"
      className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3"
    >
      <h2 id="admin-insights-heading" className="sr-only">
        Menu insights and quick counter tools
      </h2>

      {/* Card 1: Sold-Out Restock Queue */}
      <article className="flex flex-col justify-between rounded-2xl border-2 border-paper-foreground/15 bg-paper p-5 sm:p-6 text-paper-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-10 place-items-center rounded-xl border border-paper-line bg-paper-track dark:border-zinc-700 dark:bg-zinc-800">
                <PackageCheck
                  className="size-5 text-paper-foreground dark:text-accent"
                  aria-hidden="true"
                />
              </span>
              <div>
                <h3 className="font-heading text-xl font-extrabold tracking-tight">
                  Restock queue
                </h3>
                <p className="text-sm text-paper-muted dark:text-zinc-400">
                  1-click availability restore
                </p>
              </div>
            </div>
            {soldOutItems.length > 0 && (
              <button
                type="button"
                onClick={onRestockAll}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-600/12 px-3 py-1.5 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500 dark:hover:text-zinc-950"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                <span>Restock all</span>
              </button>
            )}
          </div>

          {soldOutItems.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="size-6 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-bold">Everything is in stock</p>
                <p className="text-sm opacity-85">
                  All {items.length} menu items can be ordered by guests right
                  now.
                </p>
              </div>
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {soldOutItems.slice(0, 4).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-paper-line bg-paper-track/65 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold">{item.name}</p>
                    <p className="text-xs sm:text-sm font-medium text-paper-muted capitalize dark:text-zinc-400">
                      {item.category} · ₹
                      {Number(item.price).toLocaleString("en-IN")} · Serves{" "}
                      {item.serves}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestockItem(item.id)}
                    className="min-h-10 shrink-0 cursor-pointer rounded-xl border border-paper-foreground/25 bg-paper px-3 py-1.5 text-sm font-bold transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
                  >
                    Mark ready
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="mt-4 border-t border-paper-line/70 pt-3 text-sm font-medium text-paper-muted dark:border-zinc-800 dark:text-zinc-400">
          Tip: Toggle any row switch to pause orders mid-rush without deleting
          the item.
        </p>
      </article>

      {/* Card 2: Category Breakdown */}
      <article className="flex flex-col justify-between rounded-2xl border-2 border-paper-foreground/15 bg-paper p-5 sm:p-6 text-paper-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-heading text-xl font-extrabold tracking-tight">
                Category mix
              </h3>
              <p className="text-sm text-paper-muted dark:text-zinc-400">
                Click a category to filter the menu
              </p>
            </div>
            {activeCategory !== "all" && (
              <button
                type="button"
                onClick={() => onSelectCategory("all")}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-sm font-bold text-amber-700 hover:underline dark:text-accent"
              >
                Show all
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {CATEGORIES_ORDER.map(({ key, label }) => {
              const group = items.filter((item) => item.category === key);
              const count = group.length;
              const pct = Math.round((count / totalCount) * 100);
              const avg = count
                ? Math.round(
                    group.reduce((sum, i) => sum + (Number(i.price) || 0), 0) /
                      count,
                  )
                : 0;
              const isActive = activeCategory === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectCategory(isActive ? "all" : key)}
                  className={cn(
                    "w-full cursor-pointer rounded-xl border p-3 text-left transition-colors",
                    isActive
                      ? "border-accent-foreground bg-accent/20 dark:border-accent dark:bg-accent/15"
                      : "border-paper-line/80 bg-paper-track/50 hover:bg-paper-track dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:bg-zinc-800/70",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-sm sm:text-base font-bold">
                    <span className="inline-flex items-center gap-2">
                      <CategoryIcon category={key} className="size-4 sm:size-5" />
                      <span>{label}</span>
                    </span>
                    <span className="tabular-nums text-paper-muted dark:text-zinc-400">
                      {count} {count === 1 ? "item" : "items"} · Avg ₹{avg}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-paper-line/60 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </article>

      {/* Card 3: Catalog Health & Pricing Snapshot (derived strictly from food_items) */}
      <article className="flex flex-col justify-between rounded-2xl border-2 border-paper-foreground/15 bg-paper p-5 sm:p-6 text-paper-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl border border-paper-line bg-paper-track dark:border-zinc-700 dark:bg-zinc-800">
              <IndianRupee
                className="size-5 text-amber-600 dark:text-accent"
                aria-hidden="true"
              />
            </span>
            <div>
              <h3 className="font-heading text-xl font-extrabold tracking-tight">
                Catalog snapshot
              </h3>
              <p className="text-sm text-paper-muted dark:text-zinc-400">
                Pricing, portions &amp; listing completeness
              </p>
            </div>
          </div>

          <ul className="mt-4 space-y-2.5">
            <li className="flex items-center justify-between gap-3 rounded-xl border border-paper-line/80 bg-paper-track/50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold">
                  Highest priced item
                </p>
                <p className="truncate text-xs sm:text-sm text-paper-muted dark:text-zinc-400">
                  {highestPriced ? highestPriced.name : "—"}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-paper-line bg-paper px-2.5 py-0.5 font-mono text-xs sm:text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-800">
                {highestPriced
                  ? `₹${Number(highestPriced.price).toLocaleString("en-IN")}`
                  : "—"}
              </span>
            </li>

            <li className="flex items-center justify-between gap-3 rounded-xl border border-paper-line/80 bg-paper-track/50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold">
                  Entry priced item
                </p>
                <p className="truncate text-xs sm:text-sm text-paper-muted dark:text-zinc-400">
                  {lowestPriced ? lowestPriced.name : "—"}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-paper-line bg-paper px-2.5 py-0.5 font-mono text-xs sm:text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-800">
                {lowestPriced
                  ? `₹${Number(lowestPriced.price).toLocaleString("en-IN")}`
                  : "—"}
              </span>
            </li>

            <li className="flex items-center justify-between gap-3 rounded-xl border border-paper-line/80 bg-paper-track/50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="flex min-w-0 items-center gap-2.5">
                <Users
                  className="size-4 shrink-0 text-paper-muted dark:text-zinc-400"
                  aria-hidden="true"
                />
                <span className="truncate text-sm sm:text-base font-bold">
                  Group sharing (2+ serves)
                </span>
              </div>
              <span className="shrink-0 rounded-full border border-paper-line bg-paper px-2.5 py-0.5 font-mono text-xs sm:text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-800">
                {sharingItemsCount}
              </span>
            </li>

            <li className="flex items-center justify-between gap-3 rounded-xl border border-paper-line/80 bg-paper-track/50 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div className="flex min-w-0 items-center gap-2.5">
                <ImageOff
                  className="size-4 shrink-0 text-paper-muted dark:text-zinc-400"
                  aria-hidden="true"
                />
                <span className="truncate text-sm sm:text-base font-bold">
                  Missing photo / description
                </span>
              </div>
              <span className="shrink-0 rounded-full border border-paper-line bg-paper px-2.5 py-0.5 font-mono text-xs sm:text-sm font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-800">
                {missingImagesCount} / {missingDescCount}
              </span>
            </li>
          </ul>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-paper-line/70 pt-4 dark:border-zinc-800">
          <span className="text-sm font-medium text-paper-muted dark:text-zinc-400">
            Counter menu sheet
          </span>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border-2 border-paper-foreground/25 bg-paper-track px-3.5 py-1.5 text-sm font-bold transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </article>
    </section>
  );
}
