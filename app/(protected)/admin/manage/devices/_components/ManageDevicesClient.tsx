"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Gamepad2,
  Layers,
  Monitor,
  Pencil,
  Plus,
  PlusCircle,
  Power,
  PowerOff,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  DEVICE_TYPE_META,
  formatDeviceRateSummary,
  getDeviceStats,
} from "@/lib/utils/deviceHelpers";
import type {
  addStationToDeviceInput,
  deviceAddInput,
  updateDeviceInput,
} from "@/lib/validations/deviceValidation";
import ManageDeviceCard, {
  DeviceCategoryIcon,
  DeviceStatusBadge,
} from "@/app/_custom-components/cards/ManageDeviceCard";
import DeviceFormDialog, { type DialogActionResult } from "./DeviceFormDialog";
import StationFormDialog from "./StationFormDialog";
import type {
  DeviceCategory,
  DeviceWithStations,
  ManageDevicesClientProps,
} from "@/types/deviceTypes";

const QUICK_ADD_TYPES: DeviceCategory[] = ["console", "pc", "vr", "arcade"];

/**
 * Interactive admin client view for managing lounge devices and their stations.
 */
export default function ManageDevicesClient({
  initialDevices,
  onAddDevice,
  onUpdateDevice,
  onDeleteDevice,
  onAddStation,
  onDeleteStation,
  onToggleStationMaintenance,
}: ManageDevicesClientProps) {
  const [devices, setDevices] = useState<DeviceWithStations[]>(initialDevices);
  const [prevInitialDevices, setPrevInitialDevices] =
    useState<DeviceWithStations[]>(initialDevices);

  if (initialDevices !== prevInitialDevices) {
    setPrevInitialDevices(initialDevices);
    setDevices(initialDevices);
  }

  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(
    initialDevices[0]?.id ?? null,
  );

  // Dialog states
  const [deviceDialogOpen, setDeviceDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<DeviceWithStations | null>(
    null,
  );
  const [defaultDeviceType, setDefaultDeviceType] =
    useState<DeviceCategory>("console");
  const [stationDialogOpen, setStationDialogOpen] = useState(false);

  // Two-click delete confirmation key ("device:<id>" or "station:<id>")
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inspectorRef = useRef<HTMLElement>(null);
  const pendingToastRef = useRef<Parameters<typeof toast.add>[0] | null>(null);
  const busyActionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current);
      }
    };
  }, []);

  const selectedDevice = useMemo(() => {
    if (devices.length === 0) return null;
    return devices.find((d) => d.id === selectedDeviceId) ?? devices[0];
  }, [devices, selectedDeviceId]);

  const overviewStats = useMemo(() => {
    let totalStations = 0;
    let bookableStations = 0;
    let devicesOffCount = 0;

    for (const device of devices) {
      const stats = getDeviceStats(device);
      totalStations += stats.totalCount;
      bookableStations += stats.liveCount;
      if (stats.status === "off") {
        devicesOffCount += 1;
      }
    }

    const maintenanceStations = totalStations - bookableStations;
    const bookablePercent =
      totalStations > 0 ? Math.round((bookableStations / totalStations) * 100) : 0;

    return {
      totalDevices: devices.length,
      totalStations,
      bookableStations,
      maintenanceStations,
      devicesOffCount,
      bookablePercent,
    };
  }, [devices]);

  const selectedStats = selectedDevice ? getDeviceStats(selectedDevice) : null;

  function armDeleteKey(key: string) {
    setConfirmDeleteKey(key);
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
    }
    deleteTimerRef.current = setTimeout(() => {
      setConfirmDeleteKey((current) => (current === key ? null : current));
    }, 3000);
  }

  function clearArmedDelete() {
    setConfirmDeleteKey(null);
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
  }

  function handleSelectDevice(deviceId: string) {
    setSelectedDeviceId(deviceId);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      inspectorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleOpenAddDevice(presetType: DeviceCategory = "console") {
    setEditingDevice(null);
    setDefaultDeviceType(presetType);
    setDeviceDialogOpen(true);
  }

  function handleOpenEditDevice(device: DeviceWithStations) {
    setEditingDevice(device);
    setDefaultDeviceType(device.type);
    setDeviceDialogOpen(true);
  }

  function flushPendingToast() {
    const nextToast = pendingToastRef.current;
    if (!nextToast) return;
    pendingToastRef.current = null;
    // Wait a frame so dialog dismissal & focus return settle before announcing the toast.
    requestAnimationFrame(() => toast.add(nextToast));
  }

  async function submitDialogAction<
    T extends { success: boolean; message?: string },
  >(
    action: (() => Promise<T>) | undefined,
    fallbackError: string,
    buildSuccessToast: (result: T) => Parameters<typeof toast.add>[0],
  ): Promise<DialogActionResult | void> {
    if (!action) return;
    try {
      const result = await action();
      if (!result.success) {
        return {
          success: false,
          message: result.message ?? fallbackError,
        };
      }
      pendingToastRef.current = buildSuccessToast(result);
      return { success: true };
    } catch {
      return {
        success: false,
        message: fallbackError,
      };
    }
  }

  async function runInlineAction<
    T extends { success: boolean; message?: string },
  >(
    actionKey: string,
    action: (() => Promise<T>) | undefined,
    errorTitle: string,
    fallbackErrorDescription: string,
    onSuccess: (result: T) => void,
  ) {
    if (!action || busyActionsRef.current.has(actionKey)) return;
    busyActionsRef.current.add(actionKey);
    try {
      const result = await action();
      if (!result.success) {
        toast.add({
          type: "error",
          title: errorTitle,
          description: result.message ?? fallbackErrorDescription,
        });
        return;
      }
      onSuccess(result);
    } catch {
      toast.add({
        type: "error",
        title: errorTitle,
        description: fallbackErrorDescription,
      });
    } finally {
      busyActionsRef.current.delete(actionKey);
    }
  }

  async function handleSubmitAddDevice(input: deviceAddInput) {
    return submitDialogAction(
      onAddDevice ? () => onAddDevice(input) : undefined,
      "Could not add device.",
      () => ({
        type: "success",
        title: "Device added",
        description:
          input.units === 0
            ? `${input.deviceName} added with no stations yet.`
            : `${input.deviceName} added with ${input.units} ${input.units === 1 ? "station" : "stations"}.`,
      }),
    );
  }

  async function handleSubmitUpdateDevice(input: updateDeviceInput) {
    return submitDialogAction(
      onUpdateDevice ? () => onUpdateDevice(input) : undefined,
      "Could not update device.",
      (result) => ({
        type: "success",
        title: "Device updated",
        description: `${result.data?.deviceName ?? input.deviceName ?? "Device"} changes saved.`,
      }),
    );
  }

  async function handleDeleteDeviceClick(device: DeviceWithStations) {
    const key = `device:${device.id}`;
    if (confirmDeleteKey !== key) {
      armDeleteKey(key);
      return;
    }
    clearArmedDelete();
    await runInlineAction(
      key,
      onDeleteDevice ? () => onDeleteDevice(device.id) : undefined,
      "Could not delete device",
      `Failed to delete ${device.deviceName}.`,
      () => {
        toast.add({
          type: "success",
          title: "Device deleted",
          description: `${device.deviceName} and its stations were removed.`,
        });
      },
    );
  }

  async function handleSubmitAddStation(input: addStationToDeviceInput) {
    const deviceName = devices.find((d) => d.id === input.deviceId)?.deviceName;
    const stationLabel = input.frontendLabel
      ? `"${input.frontendLabel}"`
      : "New station";
    const statusSuffix = input.maintainance ? " in maintenance" : "";

    return submitDialogAction(
      onAddStation ? () => onAddStation(input) : undefined,
      "Could not add station.",
      () => ({
        type: "success",
        title: "Station added",
        description: `${stationLabel} added to ${deviceName ?? "device"}${statusSuffix}.`,
      }),
    );
  }

  async function handleDeleteStationClick(stationId: string) {
    const key = `station:${stationId}`;
    if (confirmDeleteKey !== key) {
      armDeleteKey(key);
      return;
    }
    clearArmedDelete();
    const deviceName = selectedDevice?.deviceName;
    const stationLabel = selectedDevice?.game_stations.find(
      (s) => s.id === stationId,
    )?.frontendLabel;

    await runInlineAction(
      key,
      onDeleteStation ? () => onDeleteStation(stationId) : undefined,
      "Could not delete station",
      "Failed to delete station.",
      () => {
        toast.add({
          type: "success",
          title: "Station deleted",
          description: stationLabel
            ? `${stationLabel} removed from ${deviceName ?? "device"}.`
            : "Station removed.",
        });
      },
    );
  }

  async function handleToggleMaintenance(stationId: string) {
    const deviceName = selectedDevice?.deviceName;
    const stationLabel = selectedDevice?.game_stations.find(
      (s) => s.id === stationId,
    )?.frontendLabel;

    await runInlineAction(
      `maintenance:${stationId}`,
      onToggleStationMaintenance
        ? () => onToggleStationMaintenance(stationId)
        : undefined,
      "Could not update station",
      "Failed to update maintenance status.",
      (result) => {
        const inMaintenance = Boolean(result.currentlyInMaintainance);
        toast.add({
          type: "success",
          title: inMaintenance ? "Station in maintenance" : "Station is live",
          description: stationLabel
            ? `${stationLabel} (${deviceName ?? "device"}) is now ${inMaintenance ? "in maintenance" : "open for booking"}.`
            : `Station is now ${inMaintenance ? "in maintenance" : "open for booking"}.`,
        });
      },
    );
  }

  const ringStyle =
    overviewStats.totalStations > 0
      ? {
          background: `conic-gradient(var(--color-emerald-500, #10b981) ${overviewStats.bookablePercent}%, var(--color-amber-500, #f59e0b) 0)`,
        }
      : {
          background: "var(--border)",
        };

  return (
    <main className="w-full px-4 pt-24 pb-16 sm:px-6 sm:pt-28 lg:px-10 lg:pt-32 xl:px-12">
      {/* Top Hero Header */}
      <header className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <Link
            href="/Dashboard"
            className="mb-3 inline-flex items-center gap-2 rounded-full border border-paper-line bg-paper px-4 py-1.5 text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
          >
            <ArrowLeft className="size-4 sm:size-5" aria-hidden="true" />
            <span>Back to Front Desk</span>
          </Link>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-none text-foreground">
            Manage Devices<span className="text-accent">.</span>
          </h1>
          <p className="mt-3 max-w-3xl text-base sm:text-lg lg:text-xl font-medium text-muted-foreground">
            Every device in the lounge, the stations behind it, and what can be
            booked right now.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleOpenAddDevice("console")}
            className="inline-flex min-h-13 cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-accent-foreground bg-accent px-6 py-3 text-base sm:text-lg font-extrabold text-accent-foreground shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Plus className="size-5 md:hidden" strokeWidth={2.8} aria-hidden="true" />
            <PlusCircle
              className="hidden size-6 md:block"
              strokeWidth={2.4}
              aria-hidden="true"
            />
            <span>Add new device</span>
          </button>
        </div>
      </header>

      {/* Top 3-Card Insights Rail */}
      <aside
        aria-label="Lounge device summary and shortcuts"
        className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {/* Card 1: Station Availability Donut Ring & Legend */}
        <section className="flex flex-col justify-center rounded-2xl border-2 border-paper-foreground/15 bg-paper p-5 sm:p-6 text-paper-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
          <div className="flex flex-wrap items-center justify-center gap-5 sm:flex-nowrap sm:justify-start">
            <div
              className="relative grid size-32 sm:size-36 shrink-0 place-items-center rounded-full"
              style={ringStyle}
              role="img"
              aria-label={`${overviewStats.bookablePercent}% of ${overviewStats.totalStations} stations are bookable`}
            >
              <div className="grid size-24 sm:size-28 place-items-center rounded-full bg-paper text-center dark:bg-zinc-900">
                <div className="leading-tight">
                  <span className="block font-heading text-3xl sm:text-4xl font-extrabold tabular-nums">
                    {overviewStats.totalStations}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-paper-muted dark:text-zinc-400">
                    stations
                  </span>
                </div>
              </div>
            </div>

            <ul className="min-w-44 flex-1 space-y-2.5 text-sm sm:text-base">
              <li className="flex items-center gap-2.5 text-paper-muted dark:text-zinc-400">
                <CheckCircle2
                  className="size-4 sm:size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span className="font-medium">Bookable</span>
                <strong className="ml-auto font-heading text-base sm:text-lg font-extrabold text-paper-foreground tabular-nums dark:text-zinc-100">
                  {overviewStats.bookableStations}
                </strong>
              </li>
              <li className="flex items-center gap-2.5 text-paper-muted dark:text-zinc-400">
                <Wrench
                  className="size-4 sm:size-5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span className="font-medium">In maintenance</span>
                <strong className="ml-auto font-heading text-base sm:text-lg font-extrabold text-paper-foreground tabular-nums dark:text-zinc-100">
                  {overviewStats.maintenanceStations}
                </strong>
              </li>
              <li className="flex items-center gap-2.5 text-paper-muted dark:text-zinc-400">
                <PowerOff
                  className="size-4 sm:size-5 shrink-0 text-red-600 dark:text-red-400"
                  aria-hidden="true"
                />
                <span className="font-medium">Devices off</span>
                <strong className="ml-auto font-heading text-base sm:text-lg font-extrabold text-paper-foreground tabular-nums dark:text-zinc-100">
                  {overviewStats.devicesOffCount}
                </strong>
              </li>
              <li className="flex items-center gap-2.5 text-paper-muted dark:text-zinc-400">
                <Layers
                  className="size-4 sm:size-5 shrink-0 text-paper-muted dark:text-zinc-400"
                  aria-hidden="true"
                />
                <span className="font-medium">Devices in total</span>
                <strong className="ml-auto font-heading text-base sm:text-lg font-extrabold text-paper-foreground tabular-nums dark:text-zinc-100">
                  {overviewStats.totalDevices}
                </strong>
              </li>
            </ul>
          </div>
        </section>

        {/* Card 2: How Maintenance Works */}
        <section className="flex flex-col justify-center rounded-2xl border-2 border-paper-foreground/15 bg-paper p-5 sm:p-6 text-paper-foreground dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
          <h2 className="mb-3 flex items-center gap-2 font-heading text-lg sm:text-xl font-extrabold tracking-tight">
            <Wrench className="size-5 text-amber-600 dark:text-accent" aria-hidden="true" />
            <span>How maintenance works</span>
          </h2>
          <ul className="divide-y divide-paper-line text-sm sm:text-base text-paper-muted dark:divide-zinc-800 dark:text-zinc-400">
            <li className="flex items-start gap-3 pb-2.5">
              <Wrench
                className="mt-1 size-4 sm:size-5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>
                Switch a station to maintenance and the front desk can no longer
                book it.
              </span>
            </li>
            <li className="flex items-start gap-3 py-2.5">
              <Power
                className="mt-1 size-4 sm:size-5 shrink-0 text-red-600 dark:text-red-400"
                aria-hidden="true"
              />
              <span>
                When every station of a device is in maintenance, the whole
                device switches off.
              </span>
            </li>
            <li className="flex items-start gap-3 pt-2.5">
              <Trash2
                className="mt-1 size-4 sm:size-5 shrink-0 text-paper-muted dark:text-zinc-400"
                aria-hidden="true"
              />
              <span>
                Delete removes a station for good. Maintenance is the way to
                pause it and bring it back.
              </span>
            </li>
          </ul>
        </section>

        {/* Card 3: Manage Games Shortcut */}
        <section className="flex flex-col justify-between rounded-2xl border-2 border-accent-foreground bg-accent p-5 sm:p-6 text-accent-foreground md:col-span-2 xl:col-span-1">
          <div>
            <div className="mb-2 flex items-center gap-2.5">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-foreground/12 text-accent-foreground">
                <Gamepad2 className="size-6" aria-hidden="true" />
              </span>
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight">
                Looking for games?
              </h2>
            </div>
            <p className="text-sm sm:text-base font-semibold text-accent-foreground/85">
              Which games each device offers is set on the Manage games page.
            </p>
          </div>

          <Link
            href="/admin/manage/games"
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-foreground px-5 py-2.5 text-base sm:text-lg font-extrabold text-accent transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-foreground"
          >
            <Gamepad2 className="size-5" aria-hidden="true" />
            <span>Manage games</span>
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        </section>
      </aside>

      {/* Main Split: Devices Grid (Left) + Sticky Station Inspector (Right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Device Cards Grid */}
        <section aria-labelledby="devices-grid-heading" className="lg:col-span-7 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="devices-grid-heading"
              className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground"
            >
              Your devices
            </h2>
            <p className="text-sm sm:text-base font-medium text-muted-foreground">
              Select a card to manage its stations
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {devices.map((device) => (
              <ManageDeviceCard
                key={device.id}
                device={device}
                isSelected={selectedDevice?.id === device.id}
                isConfirmingDelete={confirmDeleteKey === `device:${device.id}`}
                onSelect={handleSelectDevice}
                onEdit={handleOpenEditDevice}
                onDelete={handleDeleteDeviceClick}
              />
            ))}

            {/* Quick-Add Device Dashed Card */}
            <div className="col-span-full flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-paper-line bg-paper/50 p-6 text-center transition-colors hover:border-accent dark:border-zinc-700 dark:bg-zinc-900/40 dark:hover:border-accent">
              <button
                type="button"
                onClick={() => handleOpenAddDevice("console")}
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-4 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <PlusCircle className="size-8 text-amber-600 dark:text-accent" aria-hidden="true" />
                <span className="font-heading text-lg sm:text-xl font-extrabold text-foreground">
                  Add new device
                </span>
                <span className="text-sm sm:text-base text-muted-foreground">
                  Pick a type to start
                </span>
              </button>

              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {QUICK_ADD_TYPES.map((typeKey) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => handleOpenAddDevice(typeKey)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-paper-line bg-paper-track px-3.5 py-1 text-sm font-bold text-paper-foreground transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
                  >
                    <DeviceCategoryIcon type={typeKey} className="size-4" />
                    <span>{DEVICE_TYPE_META[typeKey].label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right: Sticky Station Inspector */}
        <aside
          ref={inspectorRef}
          aria-live="polite"
          aria-label="Selected device stations"
          className="scroll-mt-28 rounded-2xl border-2 border-paper-foreground/15 bg-paper p-5 sm:p-6 text-paper-foreground lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          {!selectedDevice || !selectedStats ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="grid size-14 place-items-center rounded-2xl border border-paper-line bg-paper-track text-paper-muted dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                <Monitor className="size-7" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-heading text-xl font-extrabold">
                No devices yet
              </h2>
              <p className="mt-1 text-sm sm:text-base text-paper-muted dark:text-zinc-400">
                Add your first device to start creating stations.
              </p>
              <button
                type="button"
                onClick={() => handleOpenAddDevice("console")}
                className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-accent-foreground bg-accent px-4 py-2 text-sm sm:text-base font-extrabold text-accent-foreground"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Add new device</span>
              </button>
            </div>
          ) : (
            <div>
              {/* Inspector Header */}
              <div className="flex items-start gap-3.5">
                <div className="relative size-20 sm:size-22 shrink-0 overflow-hidden rounded-xl border border-paper-line bg-white dark:border-zinc-700 dark:bg-zinc-100">
                  <Image
                    src={
                      (
                        DEVICE_TYPE_META[selectedDevice.type] ??
                        DEVICE_TYPE_META.console
                      ).imageUrl
                    }
                    alt=""
                    fill
                    sizes="96px"
                    className={cn(
                      "object-contain p-2",
                      selectedStats.status === "off" && "grayscale opacity-45",
                    )}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                      {selectedDevice.deviceName}
                    </h2>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditDevice(selectedDevice)}
                        aria-label={`Edit ${selectedDevice.deviceName}`}
                        className="grid size-9 cursor-pointer place-items-center rounded-xl border border-paper-line bg-paper-track text-paper-foreground transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteDeviceClick(selectedDevice)}
                        aria-label={
                          confirmDeleteKey === `device:${selectedDevice.id}`
                            ? `Confirm delete ${selectedDevice.deviceName}`
                            : `Delete ${selectedDevice.deviceName}`
                        }
                        className={cn(
                          "inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors",
                          confirmDeleteKey === `device:${selectedDevice.id}`
                            ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
                            : "border-paper-line bg-paper-track text-paper-muted hover:border-red-600 hover:bg-red-600 hover:text-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-red-500 dark:hover:bg-red-600 dark:hover:text-white",
                        )}
                      >
                        {confirmDeleteKey === `device:${selectedDevice.id}` ? (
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

                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm sm:text-base text-paper-muted dark:text-zinc-400">
                    <DeviceCategoryIcon
                      type={selectedDevice.type}
                      className="size-4 shrink-0"
                    />
                    <span>
                      {(
                        DEVICE_TYPE_META[selectedDevice.type] ??
                        DEVICE_TYPE_META.console
                      ).label}
                      , {formatDeviceRateSummary(selectedDevice)}
                    </span>
                  </p>

                  {Number(selectedDevice.extraConsolePrice) > 0 && (
                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-paper-muted dark:text-zinc-400">
                      +₹
                      {Number(selectedDevice.extraConsolePrice).toLocaleString(
                        "en-IN",
                      )}{" "}
                      extra Controller Price
                    </p>
                  )}

                  <div className="mt-2">
                    <DeviceStatusBadge status={selectedStats.status} />
                  </div>
                </div>
              </div>

              {/* Mini Station Metrics */}
              <div className="my-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-paper-line/80 bg-paper-track/70 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="block font-heading text-2xl sm:text-3xl font-extrabold tabular-nums leading-none">
                    {selectedStats.totalCount}
                  </span>
                  <span className="mt-1 block text-xs sm:text-sm font-medium text-paper-muted dark:text-zinc-400">
                    stations
                  </span>
                </div>
                <div className="rounded-xl border border-paper-line/80 bg-paper-track/70 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="block font-heading text-2xl sm:text-3xl font-extrabold text-emerald-700 tabular-nums leading-none dark:text-emerald-400">
                    {selectedStats.liveCount}
                  </span>
                  <span className="mt-1 block text-xs sm:text-sm font-medium text-paper-muted dark:text-zinc-400">
                    bookable
                  </span>
                </div>
                <div className="rounded-xl border border-paper-line/80 bg-paper-track/70 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <span className="block font-heading text-2xl sm:text-3xl font-extrabold text-amber-700 tabular-nums leading-none dark:text-amber-400">
                    {selectedStats.maintenanceCount}
                  </span>
                  <span className="mt-1 block text-xs sm:text-sm font-medium text-paper-muted dark:text-zinc-400">
                    maintenance
                  </span>
                </div>
              </div>

              {/* Stations Header + Add Button */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-heading text-lg sm:text-xl font-extrabold">
                  Stations
                </h3>
                <button
                  type="button"
                  onClick={() => setStationDialogOpen(true)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-accent-foreground bg-accent px-4 py-1.5 text-sm sm:text-base font-extrabold text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <Plus className="size-4" strokeWidth={2.6} aria-hidden="true" />
                  <span>Add station</span>
                </button>
              </div>

              {/* Station List */}
              {selectedDevice.game_stations.length === 0 ? (
                <p className="rounded-xl border border-dashed border-paper-line py-8 text-center text-sm sm:text-base font-medium text-paper-muted dark:border-zinc-700 dark:text-zinc-400">
                  No stations yet. Add the first one.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedDevice.game_stations.map((station, index) => {
                    const inMaintenance = !station.isActive;
                    const isDeletingStation =
                      confirmDeleteKey === `station:${station.id}`;

                    return (
                      <li
                        key={station.id}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors sm:flex-nowrap",
                          inMaintenance
                            ? "border-amber-500/60 bg-amber-500/8 dark:border-amber-400/45 dark:bg-amber-500/10"
                            : "border-paper-line/70 bg-paper-track/70 dark:border-zinc-800 dark:bg-zinc-950/60",
                        )}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-paper-line bg-paper font-mono text-sm font-extrabold text-paper-muted dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-base font-bold">
                                {station.frontendLabel}
                              </span>
                              {station.isBooked && station.isActive && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-xs font-bold text-sky-700 dark:border-sky-400/30 dark:text-sky-300">
                                  <CalendarClock
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  <span>Booked</span>
                                </span>
                              )}
                            </div>
                            <p
                              className={cn(
                                "text-xs sm:text-sm font-medium",
                                inMaintenance
                                  ? "text-amber-700 dark:text-amber-400"
                                  : "text-paper-muted dark:text-zinc-400",
                              )}
                            >
                              {inMaintenance
                                ? "In maintenance, can't be booked"
                                : "Open for booking"}
                            </p>
                          </div>
                        </div>

                        {/* Maintenance Switch + Delete */}
                        <div className="flex shrink-0 items-center gap-3">
                          <label
                            htmlFor={`maint-${station.id}`}
                            className="flex cursor-pointer items-center gap-2 select-none"
                          >
                            <span className="hidden text-xs sm:inline sm:text-sm font-semibold text-paper-muted dark:text-zinc-400">
                              Maintenance
                            </span>
                            <span className="relative inline-flex items-center">
                              <input
                                id={`maint-${station.id}`}
                                type="checkbox"
                                role="switch"
                                {...({ switch: "" } as Record<string, string>)}
                                checked={inMaintenance}
                                onChange={() =>
                                  handleToggleMaintenance(station.id)
                                }
                                aria-label={`Maintenance for ${selectedDevice.deviceName} ${station.frontendLabel}`}
                                className="peer sr-only"
                              />
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "relative h-6 w-11 rounded-full border-2 transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                                  "after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform after:duration-200",
                                  inMaintenance
                                    ? "border-amber-600 bg-amber-500 after:translate-x-5"
                                    : "border-paper-line bg-zinc-400/70 dark:border-zinc-600 dark:bg-zinc-700",
                                )}
                              />
                            </span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleDeleteStationClick(station.id)}
                            aria-label={
                              isDeletingStation
                                ? `Confirm delete ${station.frontendLabel}`
                                : `Delete ${station.frontendLabel}`
                            }
                            className={cn(
                              "inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors",
                              isDeletingStation
                                ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
                                : "border-paper-line bg-paper text-paper-muted hover:border-red-600 hover:bg-red-600 hover:text-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-red-500 dark:hover:bg-red-600 dark:hover:text-white",
                            )}
                          >
                            {isDeletingStation ? (
                              <>
                                <X className="size-3.5" aria-hidden="true" />
                                <span>Sure?</span>
                              </>
                            ) : (
                              <Trash2 className="size-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Add / Edit Device Modal */}
      <DeviceFormDialog
        open={deviceDialogOpen}
        editingDevice={editingDevice}
        defaultType={defaultDeviceType}
        onClose={() => {
          setDeviceDialogOpen(false);
          setEditingDevice(null);
          flushPendingToast();
        }}
        onAddDevice={handleSubmitAddDevice}
        onUpdateDevice={handleSubmitUpdateDevice}
      />

      {/* Add Station Modal */}
      <StationFormDialog
        open={stationDialogOpen}
        device={selectedDevice}
        onClose={() => {
          setStationDialogOpen(false);
          flushPendingToast();
        }}
        onAddStation={handleSubmitAddStation}
      />
    </main>
  );
}
