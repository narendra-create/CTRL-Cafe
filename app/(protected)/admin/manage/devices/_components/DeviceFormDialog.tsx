"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { IndianRupee, Layers, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  deviceAddSchema,
  updateDeviceSchema,
  type deviceAddInput,
  type updateDeviceInput,
} from "@/lib/validations/deviceValidation";
import { DEVICE_TYPE_META } from "@/lib/utils/deviceHelpers";
import { DeviceCategoryIcon } from "@/app/_custom-components/cards/ManageDeviceCard";
import type { DeviceCategory, DeviceWithStations } from "@/types/deviceTypes";

export interface DialogActionResult {
  success: boolean;
  message?: string;
}

interface DeviceFormDialogProps {
  open: boolean;
  editingDevice: DeviceWithStations | null;
  defaultType?: DeviceCategory;
  onClose: () => void;
  onAddDevice: (
    input: deviceAddInput,
  ) => DialogActionResult | void | Promise<DialogActionResult | void>;
  onUpdateDevice: (
    input: updateDeviceInput,
  ) => DialogActionResult | void | Promise<DialogActionResult | void>;
}

interface DeviceDraft {
  deviceName: string;
  type: DeviceCategory;
  units: string;
  maxPlayers: string;
  hourlyRate: string;
  extraConsolePrice: string;
}

type FieldKey = keyof DeviceDraft;
type FormErrors = Partial<Record<FieldKey, string>>;

const TYPE_OPTIONS: DeviceCategory[] = ["console", "pc", "vr", "arcade"];

function buildInitialDraft(
  editingDevice: DeviceWithStations | null,
  defaultType: DeviceCategory,
): DeviceDraft {
  if (editingDevice) {
    return {
      deviceName: editingDevice.deviceName,
      type: editingDevice.type,
      units: String(editingDevice.game_stations.length),
      maxPlayers: String(editingDevice.maxPlayers),
      hourlyRate: String(Number(editingDevice.hourlyRate) || 0),
      extraConsolePrice: editingDevice.extraConsolePrice
        ? String(Number(editingDevice.extraConsolePrice) || 0)
        : "",
    };
  }
  return {
    deviceName: "",
    type: defaultType,
    units: "1",
    maxPlayers: defaultType === "console" ? "4" : "1",
    hourlyRate: "",
    extraConsolePrice: "",
  };
}

function validateDeviceDraft(
  draft: DeviceDraft,
  editingDevice: DeviceWithStations | null,
): {
  addPayload?: deviceAddInput;
  updatePayload?: updateDeviceInput;
  errors: FormErrors;
} {
  const errors: FormErrors = {};
  const trimmedName = draft.deviceName.trim();
  if (trimmedName.length < 2) {
    errors.deviceName = "Enter a device name (at least 2 characters).";
  }

  const unitsNum = Number(draft.units);
  if (!editingDevice) {
    if (!draft.units.trim() || !Number.isInteger(unitsNum) || unitsNum < 0) {
      errors.units = "Enter 0 or more initial stations.";
    }
  }

  const playersNum = Number(draft.maxPlayers);
  if (
    !draft.maxPlayers.trim() ||
    !Number.isInteger(playersNum) ||
    playersNum < 1
  ) {
    errors.maxPlayers = "Minimum 1 player needed.";
  }

  const rateNum = Number(draft.hourlyRate);
  if (!draft.hourlyRate.trim() || Number.isNaN(rateNum) || rateNum < 0) {
    errors.hourlyRate = "Enter a valid hourly rate in ₹.";
  }

  const extraNum = draft.extraConsolePrice.trim()
    ? Number(draft.extraConsolePrice)
    : undefined;
  if (extraNum !== undefined && (Number.isNaN(extraNum) || extraNum < 0)) {
    errors.extraConsolePrice = "Extra player price cannot be negative.";
  }

  if (editingDevice) {
    const candidate: updateDeviceInput = {
      id: editingDevice.id,
      deviceName: trimmedName,
      type: draft.type,
      maxPlayers: playersNum,
      hourlyRate: rateNum,
      extraConsolePrice: extraNum,
    };
    const parsed = updateDeviceSchema.safeParse(candidate);
    if (!parsed.success || Object.keys(errors).length > 0) {
      return { errors };
    }
    return { updatePayload: parsed.data, errors: {} };
  }

  const candidate: deviceAddInput = {
    deviceName: trimmedName,
    units: unitsNum,
    type: draft.type,
    maxPlayers: playersNum,
    hourlyRate: rateNum,
    extraConsolePrice: extraNum,
  };
  const parsed = deviceAddSchema.safeParse(candidate);
  if (!parsed.success || Object.keys(errors).length > 0) {
    return { errors };
  }
  return { addPayload: parsed.data, errors: {} };
}

/**
 * Native modal dialog for adding or editing a lounge device.
 */
export default function DeviceFormDialog({
  open,
  editingDevice,
  defaultType = "console",
  onClose,
  onAddDevice,
  onUpdateDevice,
}: DeviceFormDialogProps) {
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
      className="m-auto w-11/12 max-w-2xl rounded-3xl border-2 border-paper-foreground/25 bg-paper p-0 text-paper-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {open && (
        <DeviceFormContent
          key={
            editingDevice ? `edit-${editingDevice.id}` : `add-${defaultType}`
          }
          titleId={titleId}
          editingDevice={editingDevice}
          defaultType={defaultType}
          onRequestClose={() => dialogRef.current?.close()}
          onAddDevice={onAddDevice}
          onUpdateDevice={onUpdateDevice}
        />
      )}
    </dialog>
  );
}

function DeviceFormContent({
  titleId,
  editingDevice,
  defaultType,
  onRequestClose,
  onAddDevice,
  onUpdateDevice,
}: {
  titleId: string;
  editingDevice: DeviceWithStations | null;
  defaultType: DeviceCategory;
  onRequestClose: () => void;
  onAddDevice: (
    input: deviceAddInput,
  ) => DialogActionResult | void | Promise<DialogActionResult | void>;
  onUpdateDevice: (
    input: updateDeviceInput,
  ) => DialogActionResult | void | Promise<DialogActionResult | void>;
}) {
  const baseId = useId();
  const [values, setValues] = useState<DeviceDraft>(() =>
    buildInitialDraft(editingDevice, defaultType),
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends FieldKey>(field: K, value: DeviceDraft[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (submitError) {
      setSubmitError(null);
    }
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleFieldBlur(field: FieldKey) {
    const { errors: nextErrors } = validateDeviceDraft(values, editingDevice);
    if (nextErrors[field]) {
      setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = validateDeviceDraft(values, editingDevice);
    setErrors(result.errors);
    setSubmitError(null);

    const firstError = Object.keys(result.errors)[0] as FieldKey | undefined;
    if (firstError) {
      document.getElementById(`${baseId}-${firstError}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const actionResult =
        editingDevice && result.updatePayload
          ? await onUpdateDevice(result.updatePayload)
          : !editingDevice && result.addPayload
            ? await onAddDevice(result.addPayload)
            : undefined;
      if (actionResult && !actionResult.success) {
        setSubmitError(
          actionResult.message ?? "Could not save device. Please try again.",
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
      {/* Dialog Header */}
      <div className="flex items-center justify-between gap-4 border-b border-paper-line px-5 py-4 sm:px-7 sm:py-5 dark:border-zinc-800">
        <div>
          <h1
            id={titleId}
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight"
          >
            {editingDevice
              ? `Edit ${editingDevice.deviceName}`
              : "Add new device"}
          </h1>
          <p className="mt-0.5 text-sm sm:text-base text-paper-muted dark:text-zinc-400">
            {editingDevice
              ? "Update device name, category, player limit, or pricing."
              : "Set up a device and generate its initial stations."}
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
        className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
      >
        {/* Device Name */}
        <div>
          <label
            htmlFor={`${baseId}-deviceName`}
            className="block text-sm sm:text-base font-bold"
          >
            Device name <span className="text-red-600">*</span>
          </label>
          <input
            id={`${baseId}-deviceName`}
            name="deviceName"
            type="text"
            autoFocus
            required
            value={values.deviceName}
            onChange={(e) => updateField("deviceName", e.target.value)}
            onBlur={() => handleFieldBlur("deviceName")}
            aria-invalid={Boolean(errors.deviceName)}
            aria-describedby={
              errors.deviceName ? `${baseId}-deviceName-err` : undefined
            }
            placeholder="e.g. PlayStation 5"
            className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-medium text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
          />
          {errors.deviceName && (
            <p
              id={`${baseId}-deviceName-err`}
              className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
            >
              {errors.deviceName}
            </p>
          )}
        </div>

        {/* Device Type */}
        <fieldset>
          <legend className="text-sm sm:text-base font-bold">
            Device type <span className="text-red-600">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {TYPE_OPTIONS.map((option) => {
              const selected = values.type === option;
              return (
                <label
                  key={option}
                  htmlFor={`${baseId}-type-${option}`}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-sm sm:text-base font-bold transition-all select-none",
                    selected
                      ? "border-accent-foreground bg-accent text-accent-foreground"
                      : "border-paper-line bg-paper-track text-paper-foreground hover:border-paper-foreground/35 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600",
                  )}
                >
                  <input
                    id={`${baseId}-type-${option}`}
                    type="radio"
                    name="type"
                    value={option}
                    checked={selected}
                    onChange={() => updateField("type", option)}
                    className="sr-only"
                  />
                  <DeviceCategoryIcon
                    type={option}
                    className="size-4 sm:size-5"
                  />
                  <span>{DEVICE_TYPE_META[option].label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Units (on add) + Max Players */}
        <div
          className={cn(
            "grid grid-cols-1 gap-4",
            !editingDevice && "sm:grid-cols-2",
          )}
        >
          {!editingDevice && (
            <div>
              <label
                htmlFor={`${baseId}-units`}
                className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
              >
                <Layers className="size-4" aria-hidden="true" />
                <span>
                  Initial stations <span className="text-red-600">*</span>
                </span>
              </label>
              <input
                id={`${baseId}-units`}
                name="units"
                type="number"
                inputMode="numeric"
                min={0}
                step="1"
                required
                value={values.units}
                onChange={(e) => updateField("units", e.target.value)}
                onBlur={() => handleFieldBlur("units")}
                aria-invalid={Boolean(errors.units)}
                aria-describedby={
                  errors.units ? `${baseId}-units-err` : undefined
                }
                className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-semibold tabular-nums text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
              />
              {errors.units && (
                <p
                  id={`${baseId}-units-err`}
                  className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
                >
                  {errors.units}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor={`${baseId}-maxPlayers`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <Users className="size-4" aria-hidden="true" />
              <span>
                Max players <span className="text-red-600">*</span>
              </span>
            </label>
            <input
              id={`${baseId}-maxPlayers`}
              name="maxPlayers"
              type="number"
              inputMode="numeric"
              min={1}
              step="1"
              required
              value={values.maxPlayers}
              onChange={(e) => updateField("maxPlayers", e.target.value)}
              onBlur={() => handleFieldBlur("maxPlayers")}
              aria-invalid={Boolean(errors.maxPlayers)}
              aria-describedby={
                errors.maxPlayers ? `${baseId}-maxPlayers-err` : undefined
              }
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-semibold tabular-nums text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {errors.maxPlayers && (
              <p
                id={`${baseId}-maxPlayers-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.maxPlayers}
              </p>
            )}
          </div>
        </div>

        {/* Hourly Rate & Extra Player Price */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${baseId}-hourlyRate`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <IndianRupee className="size-4" aria-hidden="true" />
              <span>
                Hourly rate (₹) <span className="text-red-600">*</span>
              </span>
            </label>
            <input
              id={`${baseId}-hourlyRate`}
              name="hourlyRate"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              required
              value={values.hourlyRate}
              onChange={(e) => updateField("hourlyRate", e.target.value)}
              onBlur={() => handleFieldBlur("hourlyRate")}
              aria-invalid={Boolean(errors.hourlyRate)}
              aria-describedby={
                errors.hourlyRate ? `${baseId}-hourlyRate-err` : undefined
              }
              placeholder="99"
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-semibold tabular-nums text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {errors.hourlyRate && (
              <p
                id={`${baseId}-hourlyRate-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.hourlyRate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${baseId}-extraConsolePrice`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <IndianRupee className="size-4" aria-hidden="true" />
              <span>Extra Controller price (optional)</span>
            </label>
            <input
              id={`${baseId}-extraConsolePrice`}
              name="extraConsolePrice"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              placeholder="50"
              value={values.extraConsolePrice}
              onChange={(e) => updateField("extraConsolePrice", e.target.value)}
              onBlur={() => handleFieldBlur("extraConsolePrice")}
              aria-invalid={Boolean(errors.extraConsolePrice)}
              aria-describedby={
                errors.extraConsolePrice
                  ? `${baseId}-extraConsolePrice-err`
                  : undefined
              }
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-semibold tabular-nums text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {errors.extraConsolePrice && (
              <p
                id={`${baseId}-extraConsolePrice-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.extraConsolePrice}
              </p>
            )}
          </div>
        </div>

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-red-600/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/40 dark:text-red-400"
          >
            {submitError}
          </div>
        )}

        {/* Footer Actions */}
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
            {submitting
              ? "Saving..."
              : editingDevice
                ? "Save changes"
                : "Create device"}
          </button>
        </div>
      </form>
    </div>
  );
}
