"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  Cookie,
  CupSoda,
  IceCreamCone,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { addFoodType } from "@/lib/validations/foodValidation";
import SnackStatCard from "@/app/_custom-components/cards/SnackStatCard";
import FoodCard from "@/app/_custom-components/cards/FoodCard";
import SnackFormDialog from "./SnackFormDialog";
import AdminSnacksInsights from "./AdminSnacksInsights";
import type {
  FoodItemSelect,
  SnackAvailabilityFilter,
  SnackCategoryFilter,
  SnackSortOption,
} from "@/types/foodTypes";
import {
  addItem,
  bulkToggleSnackAvailability,
  deleteFoodItems,
  toggleSnackAvailability,
} from "@/lib/controllers/foodController";
import { useRouter } from "next/navigation";

interface ManageSnacksClientProps {
  initialSnacks: FoodItemSelect[];
}

const CATEGORY_TABS: Array<{ key: SnackCategoryFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "snacks", label: "Snacks" },
  { key: "food", label: "Food" },
  { key: "beverage", label: "Beverage" },
  { key: "dessert", label: "Dessert" },
];

function CategoryTabIcon({ category }: { category: SnackCategoryFilter }) {
  if (category === "snacks") {
    return <Cookie className="size-4 sm:size-5" aria-hidden="true" />;
  }
  if (category === "food") {
    return <UtensilsCrossed className="size-4 sm:size-5" aria-hidden="true" />;
  }
  if (category === "beverage") {
    return <CupSoda className="size-4 sm:size-5" aria-hidden="true" />;
  }
  if (category === "dessert") {
    return <IceCreamCone className="size-4 sm:size-5" aria-hidden="true" />;
  }
  return <Sparkles className="size-4 sm:size-5" aria-hidden="true" />;
}

/**
 * Interactive admin client view for managing the café snack & beverage menu in grid view.
 */
export default function ManageSnacksClient({
  initialSnacks,
}: ManageSnacksClientProps) {
  const [snacks, setSnacks] = useState<FoodItemSelect[]>(initialSnacks);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState<SnackCategoryFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<SnackAvailabilityFilter>("all");
  const [sortOption, setSortOption] = useState<SnackSortOption>("name_asc");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current);
      }
    };
  }, []);
  useEffect(() => setSnacks(initialSnacks), [initialSnacks]);

  const stats = useMemo(() => {
    const total = snacks.length;
    const available = snacks.filter((s) => s.isAvailable).length;
    const soldOut = total - available;
    const prices = snacks.map((s) => Number(s.price) || 0);
    const avgPrice = total
      ? Math.round(prices.reduce((sum, p) => sum + p, 0) / total)
      : 0;
    const minPrice = total ? Math.min(...prices) : 0;
    const maxPrice = total ? Math.max(...prices) : 0;
    const availPercent = total ? Math.round((available / total) * 100) : 0;

    return {
      total,
      available,
      soldOut,
      avgPrice,
      minPrice,
      maxPrice,
      availPercent,
    };
  }, [snacks]);

  const categoryCounts = useMemo(() => {
    const counts: Record<SnackCategoryFilter, number> = {
      all: snacks.length,
      snacks: 0,
      food: 0,
      beverage: 0,
      dessert: 0,
    };
    for (const item of snacks) {
      counts[item.category] += 1;
    }
    return counts;
  }, [snacks]);

  const filteredSnacks = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = snacks.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (availabilityFilter === "available" && !item.isAvailable) {
        return false;
      }
      if (availabilityFilter === "sold_out" && item.isAvailable) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        (item.description ?? "").toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortOption === "name_asc") {
        return a.name.localeCompare(b.name);
      }
      if (sortOption === "price_asc") {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      }
      if (sortOption === "price_desc") {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      }
      if (sortOption === "serves_desc") {
        return b.serves - a.serves;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [snacks, searchQuery, categoryFilter, availabilityFilter, sortOption]);

  const filteredAvgPrice = useMemo(() => {
    if (!filteredSnacks.length) return 0;
    const total = filteredSnacks.reduce(
      (sum, item) => sum + (Number(item.price) || 0),
      0,
    );
    return Math.round(total / filteredSnacks.length);
  }, [filteredSnacks]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== "all" ||
    availabilityFilter !== "all";

  async function handleAddSnack(payload: addFoodType) {
    const res = await addItem(payload);
    if (!res.success) {
      toast.add({
        type: "error",
        description: res.message ?? "Failed to add item",
      });
      return;
    }
    toast.add({
      type: "success",
      title: "Snack added",
      description: `${payload.name} added.`,
    });
    setDialogOpen(false);
    router.refresh();
  }

  async function handleToggleAvailability(id: string | number) {
    const strId = String(id);
    const result = await toggleSnackAvailability(strId);
    if (!result.success) {
      toast.add({
        type: "error",
        description: result.message!,
      });
      return;
    }
    const target = snacks.find((item) => item.id === strId);

    if (target) {
      toast.add({
        type: "success",
        description: `${target.name} marked as ${result.currentAvailability ? "Available" : "Sold out"}.`,
      });
    }
    router.refresh();
  }

  async function handleRequestDelete(id: string | number) {
    const strId = String(id);
    if (confirmDeleteId === strId) {
      const res = await deleteFoodItems(strId);
      if (!res.success) {
        toast.add({
          type: "error",
          description: res.message ?? "Failed to delete",
        });
        return;
      }
      const target = snacks.find((item) => item.id === strId);
      const result = await deleteFoodItems(strId);
      if (!result.success) {
        toast.add({
          type: "error",
          title: "Unable To delete",
          description: result.message!,
        });
      }
      setConfirmDeleteId(null);
      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current);
        deleteTimerRef.current = null;
      }
      if (target) {
        toast.add({
          type: "info",
          description: `Removed "${target.name}" from the menu.`,
        });
      }
      return router.refresh();
    }

    setConfirmDeleteId(strId);
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
    }
    deleteTimerRef.current = setTimeout(() => {
      setConfirmDeleteId((current) => (current === strId ? null : current));
    }, 3000);
  }

  async function handleRestockAll() {
    const soldOutItems = snacks
      .filter((s) => !s.isAvailable)
      .map((sn) => sn.id);
    if (soldOutItems.length === 0) return;
    const result = await bulkToggleSnackAvailability(soldOutItems);
    if (!result.success) {
      toast.add({
        type: "error",
        description: result.message!,
      });
    }
    toast.add({
      type: "success",
      title: "Menu restocked",
      description: `Marked ${soldOutItems.length} sold-out ${soldOutItems.length === 1 ? "item" : "items"} as available.`,
    });
    return router.refresh();
  }

  function handleResetFilters() {
    setSearchQuery("");
    setCategoryFilter("all");
    setAvailabilityFilter("all");
    setSortOption("name_asc");
  }

  function handleExportCsv() {
    const headers = [
      "Name",
      "Category",
      "Price (INR)",
      "Serves",
      "Available",
      "Description",
    ];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = snacks.map((s) =>
      [
        escapeCell(s.name),
        escapeCell(s.category),
        String(s.price),
        String(s.serves),
        s.isAvailable ? "Available" : "Sold Out",
        escapeCell(s.description ?? ""),
      ].join(","),
    );
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ctrl-cafe-snacks-menu.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.add({
      type: "success",
      description: `Exported ${snacks.length} menu items to CSV.`,
    });
  }

  return (
    <main className="mx-auto w-full max-w-[1640px] px-4 pt-24 pb-16 sm:px-6 sm:pt-28 lg:px-10 lg:pt-32 xl:px-12">
      {/* Top Hero Header */}
      <header className="mb-7 flex flex-col justify-between gap-5 lg:mb-9 lg:flex-row lg:items-end">
        <div>
          <Link
            href="/Dashboard"
            className="mb-3 inline-flex items-center gap-2 rounded-full border border-paper-line bg-paper px-3.5 py-1.5 text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
          >
            <ArrowLeft className="size-4 sm:size-5" aria-hidden="true" />
            <span>Back to Front Desk</span>
          </Link>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight leading-none text-foreground">
            Manage Snacks<span className="text-accent">.</span>
          </h1>
          <p className="mt-2.5 max-w-2xl text-base sm:text-lg lg:text-xl font-medium text-muted-foreground">
            Control café food prices, portions, and live counter availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 border-paper-line bg-paper px-4 py-2.5 text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:bg-paper-track dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="size-4 sm:size-5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="inline-flex min-h-13 cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-accent-foreground bg-accent px-5 py-3 text-base sm:text-lg font-extrabold text-accent-foreground shadow-[0_5px_0_var(--accent-foreground)] transition-transform hover:-translate-y-0.5 active:translate-y-0.75 active:shadow-[0_1px_0_var(--accent-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {/* Conditional Lucide icon by device type */}
            <Plus
              className="size-5 md:hidden"
              strokeWidth={2.8}
              aria-hidden="true"
            />
            <PlusCircle
              className="hidden size-6 md:block"
              strokeWidth={2.4}
              aria-hidden="true"
            />
            <span>Add New Item</span>
          </button>
        </div>
      </header>

      {/* KPI Summary Strip */}
      <section
        aria-label="Menu overview statistics"
        className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5"
      >
        <SnackStatCard
          id="total-items"
          label="Total Menu Items"
          value={stats.total}
          subtitle={`${categoryCounts.snacks} snacks · ${categoryCounts.food} meals · ${categoryCounts.beverage + categoryCounts.dessert} drinks & sweets`}
          iconKey="total"
          tone="accent"
          active={categoryFilter === "all" && availabilityFilter === "all"}
          onClick={handleResetFilters}
        />
        <SnackStatCard
          id="available-items"
          label="Available Now"
          value={stats.available}
          subtitle={`${stats.availPercent}% of menu ready to serve`}
          iconKey="available"
          tone="success"
          active={availabilityFilter === "available"}
          onClick={() =>
            setAvailabilityFilter((prev) =>
              prev === "available" ? "all" : "available",
            )
          }
        />
        <SnackStatCard
          id="sold-out-items"
          label="Sold Out"
          value={stats.soldOut}
          subtitle={
            stats.soldOut > 0
              ? "Click to inspect paused items"
              : "Zero items paused at counter"
          }
          iconKey="sold_out"
          tone="danger"
          active={availabilityFilter === "sold_out"}
          onClick={() =>
            setAvailabilityFilter((prev) =>
              prev === "sold_out" ? "all" : "sold_out",
            )
          }
        />
        <SnackStatCard
          id="avg-price"
          label="Average Price"
          value={`₹${stats.avgPrice}`}
          subtitle={`Range ₹${stats.minPrice} – ₹${stats.maxPrice}`}
          iconKey="avg_price"
          tone="default"
        />
      </section>

      {/* Search, Category Tabs, Availability & Sort Controls */}
      <section
        aria-label="Filter and sort snacks"
        className="mb-6 rounded-2xl border-2 border-paper-foreground/15 bg-paper p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Bar + Mobile Filter Toggle */}
          <div className="flex flex-1 items-center gap-2.5">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-paper-muted dark:text-zinc-400"
                aria-hidden="true"
              />
              <label htmlFor="snack-search-input" className="sr-only">
                Search snacks by name, description, or category
              </label>
              <input
                id="snack-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search snacks, drinks, or ingredients..."
                className="min-h-12 w-full rounded-xl border-2 border-paper-line bg-background py-2.5 pr-11 pl-12 text-base sm:text-lg font-medium text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 border-paper-line bg-paper-track px-3.5 text-sm font-bold text-paper-foreground md:hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <SlidersHorizontal className="size-5" aria-hidden="true" />
              <span>Filters</span>
            </button>
          </div>

          {/* Availability + Sort */}
          <div
            className={cn(
              "flex-wrap items-center gap-3 md:flex",
              mobileFiltersOpen ? "flex" : "hidden",
            )}
          >
            {/* Availability Segmented Control */}
            <div
              role="group"
              aria-label="Availability filter"
              className="inline-flex rounded-xl border-2 border-paper-line bg-paper-track p-1 dark:border-zinc-700 dark:bg-zinc-800"
            >
              {(
                [
                  { key: "all", label: "All" },
                  { key: "available", label: "Available" },
                  { key: "sold_out", label: "Sold out" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAvailabilityFilter(opt.key)}
                  aria-pressed={availabilityFilter === opt.key}
                  className={cn(
                    "min-h-10 cursor-pointer rounded-lg px-3.5 py-1.5 text-sm sm:text-base font-bold transition-colors",
                    availabilityFilter === opt.key
                      ? "bg-paper text-paper-foreground shadow-xs dark:bg-zinc-950 dark:text-accent"
                      : "text-paper-muted hover:text-paper-foreground dark:text-zinc-400 dark:hover:text-zinc-200",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Sort Select */}
            <div className="relative inline-flex items-center">
              <ArrowUpDown
                className="pointer-events-none absolute left-3.5 size-4 sm:size-5 text-paper-muted dark:text-zinc-400"
                aria-hidden="true"
              />
              <label htmlFor="snack-sort-select" className="sr-only">
                Sort menu items
              </label>
              <select
                id="snack-sort-select"
                value={sortOption}
                onChange={(e) =>
                  setSortOption(e.target.value as SnackSortOption)
                }
                className="min-h-12 cursor-pointer rounded-xl border-2 border-paper-line bg-background py-2 pr-4 pl-10 text-sm sm:text-base font-bold text-foreground focus:border-accent focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="name_asc">Name (A–Z)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="serves_desc">Serves: Most first</option>
                <option value="newest">Newest added</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Snack categories"
          className="mt-4 flex gap-2.5 overflow-x-auto pb-1"
        >
          {CATEGORY_TABS.map((tab) => {
            const isSelected = categoryFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setCategoryFilter(tab.key)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm sm:text-base font-bold transition-all",
                  isSelected
                    ? "border-accent-foreground bg-accent text-accent-foreground shadow-[0_3px_0_var(--accent-foreground)]"
                    : "border-paper-line bg-paper-track text-paper-foreground hover:border-paper-foreground/35 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600",
                )}
              >
                <CategoryTabIcon category={tab.key} />
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-mono text-xs sm:text-sm font-extrabold tabular-nums",
                    isSelected
                      ? "bg-accent-foreground/15 text-accent-foreground"
                      : "bg-paper text-paper-muted dark:bg-zinc-900 dark:text-zinc-400",
                  )}
                >
                  {categoryCounts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Polite live status for screen readers */}
      <p className="sr-only" aria-live="polite">
        Showing {filteredSnacks.length} of {snacks.length} snack items.
      </p>

      {/* Menu Grid Container (scrollable with max height on small screens) */}
      <section
        aria-label="Snack menu items"
        className="overflow-clip rounded-2xl border-2 border-paper-foreground/15 bg-paper shadow-sm sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {filteredSnacks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-2xl border-2 border-paper-line bg-paper-track text-paper-muted dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
              <UtensilsCrossed className="size-8" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-heading text-2xl sm:text-3xl font-extrabold">
              {snacks.length === 0
                ? "Your snack menu is empty"
                : "No snacks match those filters"}
            </h2>
            <p className="mt-2 max-w-md text-base sm:text-lg text-paper-muted dark:text-zinc-400">
              {snacks.length === 0
                ? "Add your first snack, meal, or beverage so guests can order it with their seats."
                : "Try clearing your search or switching back to All categories."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-12 cursor-pointer rounded-xl border-2 border-paper-line bg-paper-track px-5 py-2.5 text-base font-bold text-paper-foreground transition-colors hover:bg-paper dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setDialogOpen(true)}
                className="min-h-12 cursor-pointer rounded-xl border-2 border-accent-foreground bg-accent px-5 py-2.5 text-base font-extrabold text-accent-foreground shadow-[0_4px_0_var(--accent-foreground)]"
              >
                Add New Item
              </button>
            </div>
          </div>
        ) : (
          <div className="max-h-[68dvh] overflow-y-auto overscroll-contain p-3.5 sm:p-5 lg:p-6 md:max-h-none md:overflow-visible">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {filteredSnacks.map((item, index) => (
                <FoodCard
                  key={item.id}
                  id={item.id}
                  name={item.name}
                  imageUrl={item.imageUrl}
                  price={item.price}
                  serves={item.serves}
                  description={item.description}
                  category={item.category}
                  isAvailable={item.isAvailable}
                  loadingMode={index <= 3 ? "eager" : "lazy"}
                  adminControls
                  isConfirmingDelete={confirmDeleteId === item.id}
                  onToggleAvailability={handleToggleAvailability}
                  onDelete={handleRequestDelete}
                />
              ))}
            </div>
          </div>
        )}

        {/* Dashed Bottom Quick-Add Row */}
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="flex min-h-16 w-full cursor-pointer items-center justify-center gap-2.5 border-t-2 border-dashed border-paper-line bg-transparent px-4 py-4 text-base sm:text-lg font-extrabold text-paper-muted transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-accent dark:hover:text-accent-foreground"
        >
          <Plus
            className="size-5 md:hidden"
            strokeWidth={2.8}
            aria-hidden="true"
          />
          <PlusCircle
            className="hidden size-6 md:block"
            strokeWidth={2.4}
            aria-hidden="true"
          />
          <span>Add another item</span>
        </button>

        {/* Footer Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-line bg-paper-track/65 px-5 py-4 text-sm sm:text-base font-bold text-paper-muted sm:px-7 dark:border-zinc-800 dark:bg-zinc-950/65 dark:text-zinc-400">
          <span className="tabular-nums">
            Showing {filteredSnacks.length} of {snacks.length}{" "}
            {snacks.length === 1 ? "item" : "items"} · {stats.available}{" "}
            available · {stats.soldOut} sold out
          </span>
          <span className="tabular-nums">
            Average price ₹{filteredAvgPrice.toLocaleString("en-IN")}
          </span>
        </div>
      </section>

      {/* Admin Insights & Counter Tools */}
      <AdminSnacksInsights
        items={snacks}
        activeCategory={categoryFilter}
        onSelectCategory={setCategoryFilter}
        onRestockItem={(id) => handleToggleAvailability(id)}
        onRestockAll={handleRestockAll}
        onExportCsv={handleExportCsv}
      />

      {/* Add Native Modal Dialog */}
      <SnackFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onAdd={handleAddSnack}
      />
    </main>
  );
}
