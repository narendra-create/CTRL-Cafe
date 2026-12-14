"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Wrench, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { addStationToDeviceInput } from "@/lib/validations/deviceValidation";
import type { DeviceWithStations } from "@/types/deviceTypes";

const MAX_STATION_LABEL_LENGTH = 11;

interface DialogActionResult {
  success: boolean;
  message?: string;
}

interface StationFormDialogProps {
  open: boolean;
  device: DeviceWithStations | null;
  onClose: () => void;
  onAddStation: (
    input: addStationToDeviceInput,
  ) => DialogActionResult | void | Promise<DialogActionResult | void>;
}

/**
 * Native modal dialog for adding a new station under a selected device.
 */
export default function StationFormDialog({
  open,
  device,
  onClose,
  onAddStation,
}: StationFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function isPointerOutsideDialog(
    e: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement,
  ): boolean {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        pressedOutsideRef.current = isPointerOutsideDialog(e, dialog);
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (pressedOutsideRef.current && isPointerOutsideDialog(e, dialog)) {
          dialog.close();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-11/12 max-w-lg rounded-3xl border-2 border-paper-foreground/25 bg-paper p-0 text-paper-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {open && device && (
        <StationFormContent
          key={`add-station-${device.id}-${device.game_stations.length}`}
          titleId={titleId}
          device={device}
          onRequestClose={() => dialogRef.current?.close()}
          onAddStation={onAddStation}
        />
      )}
    </dialog>
  );
}

function StationFormContent({
  titleId,
  device,
  onRequestClose,
  onAddStation,
}: {
  titleId: string;
  device: DeviceWithStations;
  onRequestClose: () => void;
  onAddStation: (
    input: addStationToDeviceInput,
  ) => DialogActionResult | void | Promise<DialogActionResult | void>;
}) {
  const baseId = useId();
  const nextNumber = device.game_stations.length + 1;
  const [frontendLabel, setFrontendLabel] = useState("");
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedFrontend = frontendLabel.trim();

    if (trimmedFrontend.length > MAX_STATION_LABEL_LENGTH) {
      setError(`Keep station label up to ${MAX_STATION_LABEL_LENGTH} characters.`);
      document.getElementById(`${baseId}-frontendLabel`)?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const actionResult = await onAddStation({
        deviceId: device.id,
        frontendLabel: trimmedFrontend || undefined,
        maintainance: isMaintenance,
      });
      if (actionResult && !actionResult.success) {
        setSubmitError(
          actionResult.message ?? "Could not add station. Please try again.",
        );
        return;
      }
      onRequestClose();
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex max-h-dvh flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-paper-line px-5 py-4 sm:px-7 sm:py-5 dark:border-zinc-800">
        <div>
          <h1
            id={titleId}
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight"
          >
            Add station
          </h1>
          <p className="mt-0.5 text-sm sm:text-base text-paper-muted dark:text-zinc-400">
            Adding a station to{" "}
            <span className="font-bold text-paper-foreground dark:text-zinc-200">
              {device.deviceName}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestClose}
          aria-label="Close dialog"
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-paper-line bg-paper-track text-paper-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-accent dark:hover:text-accent-foreground"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-frontendLabel`}
              className="block text-sm sm:text-base font-bold"
            >
              Station label (optional)
            </label>
            <span
              className={cn(
                "font-mono text-xs sm:text-sm font-bold tabular-nums",
                frontendLabel.length >= MAX_STATION_LABEL_LENGTH
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-paper-muted dark:text-zinc-400",
              )}
            >
              {frontendLabel.length}/{MAX_STATION_LABEL_LENGTH}
            </span>
          </div>
          <input
            id={`${baseId}-frontendLabel`}
            name="frontendLabel"
            type="text"
            autoFocus
            maxLength={MAX_STATION_LABEL_LENGTH}
            value={frontendLabel}
            onChange={(e) => {
              setFrontendLabel(
                e.target.value.slice(0, MAX_STATION_LABEL_LENGTH),
              );
              if (error) setError(null);
              if (submitError) setSubmitError(null);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? `${baseId}-frontendLabel-err` : `${baseId}-frontendLabel-hint`
            }
            placeholder={`Auto (e.g. Station #${nextNumber})`}
            className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-medium text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
          />
          <p
            id={`${baseId}-frontendLabel-hint`}
            className="mt-1.5 text-xs sm:text-sm text-paper-muted dark:text-zinc-400"
          >
            Leave blank to auto-number, or enter up to {MAX_STATION_LABEL_LENGTH} characters.
          </p>
          {error && (
            <p
              id={`${baseId}-frontendLabel-err`}
              className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}
        </div>

        <label
          htmlFor={`${baseId}-maintenance`}
          className={cn(
            "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 transition-colors",
            isMaintenance
              ? "border-amber-500/60 bg-amber-500/10"
              : "border-paper-line bg-paper-track/60 dark:border-zinc-800 dark:bg-zinc-950/60",
          )}
        >
          <span className="flex items-center gap-2.5">
            <Wrench
              className={cn(
                "size-5 shrink-0",
                isMaintenance
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-paper-muted dark:text-zinc-400",
              )}
              aria-hidden="true"
            />
            <span>
              <span className="block text-sm sm:text-base font-bold">
                Start in maintenance
              </span>
              <span className="block text-xs sm:text-sm text-paper-muted dark:text-zinc-400">
                Keep it paused until setup is finished
              </span>
            </span>
          </span>
          <input
            id={`${baseId}-maintenance`}
            type="checkbox"
            checked={isMaintenance}
            onChange={(e) => {
              setIsMaintenance(e.target.checked);
              if (submitError) setSubmitError(null);
            }}
            className="size-5 shrink-0 cursor-pointer accent-amber-500"
          />
        </label>

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-red-600/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/40 dark:text-red-400"
          >
            {submitError}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-paper-line pt-4 sm:flex-row sm:justify-end dark:border-zinc-800">
          <button
            type="button"
            onClick={onRequestClose}
            disabled={submitting}
            className="min-h-12 cursor-pointer rounded-xl border-2 border-paper-line bg-transparent px-5 py-2.5 text-base font-bold transition-colors hover:bg-paper-track disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 cursor-pointer rounded-xl border-2 border-accent-foreground bg-accent px-6 py-2.5 text-base font-extrabold text-accent-foreground transition-colors hover:bg-accent/90 disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add station"}
          </button>
        </div>
      </form>
    </div>
  );
}
