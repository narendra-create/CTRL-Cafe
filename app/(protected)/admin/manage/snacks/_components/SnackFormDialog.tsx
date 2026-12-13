"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  ChefHat,
  Cookie,
  CupSoda,
  IceCreamCone,
  ImagePlus,
  IndianRupee,
  Sparkles,
  Upload,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addFoodInput,
  type addFoodType,
} from "@/lib/validations/foodValidation";
import type { FoodCategory } from "@/types/foodTypes";
import { uploadToCloudinary } from "@/lib/utils/imageFunctions";

interface SnackFormDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (payload: addFoodType) => void | Promise<void>;
}

type FormFieldKey = keyof addFoodType;
type FormErrors = Partial<Record<FormFieldKey, string>>;

interface RawFormDraft {
  name: string;
  description: string;
  price: string;
  serves: string;
  category: FoodCategory;
  imageUrl: string;
}

const CATEGORY_OPTIONS: Array<{
  value: FoodCategory;
  label: string;
}> = [
  { value: "snacks", label: "Snacks" },
  { value: "food", label: "Food" },
  { value: "beverage", label: "Beverage" },
  { value: "dessert", label: "Dessert" },
];

// --placeholder: sample image presets for quick UI testing; replace with Cloudinary upload later
const SAMPLE_IMAGE_PRESETS = [
  {
    label: "Loaded Fries",
    url: "https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg",
  },
  {
    label: "Iced Coffee",
    url: "https://images.pexels.com/photos/2615323/pexels-photo-2615323.jpeg",
  },
  {
    label: "Choco Brownie",
    url: "https://images.pexels.com/photos/45202/brownie-dessert-cake-sweet-45202.jpeg",
  },
];

const INITIAL_DRAFT: RawFormDraft = {
  name: "",
  description: "",
  price: "",
  serves: "1",
  category: "snacks",
  imageUrl: "",
};

function parseDraftWithZod(draft: RawFormDraft): {
  data?: addFoodType;
  errors: FormErrors;
} {
  const errors: FormErrors = {};

  if (!draft.price.trim() || Number.isNaN(Number(draft.price))) {
    errors.price = "Enter a valid non-negative price in ₹.";
  }

  const servesNum = Number(draft.serves);
  if (!draft.serves.trim() || !Number.isInteger(servesNum) || servesNum < 1) {
    errors.serves = "Serves must be a whole number of at least 1.";
  }

  if (draft.imageUrl.trim()) {
    const trimmedUrl = draft.imageUrl.trim();
    const looksValid =
      trimmedUrl.startsWith("/") ||
      trimmedUrl.startsWith("https://") ||
      trimmedUrl.startsWith("http://") ||
      trimmedUrl.startsWith("data:image/");
    if (!looksValid) {
      errors.imageUrl = "Use an https:// URL, /local path, or leave blank.";
    }
  }

  const candidate: addFoodType = {
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    price: Number(draft.price),
    serves: servesNum,
    imageUrl: draft.imageUrl.trim() || null,
    category: draft.category,
  };

  const parsed = addFoodInput.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as FormFieldKey | undefined;
      if (key && !errors[key]) {
        errors[key] = issue.message;
      }
    }
  }

  if (Object.keys(errors).length > 0 || !parsed.success) {
    return { errors };
  }

  return { data: parsed.data, errors: {} };
}

function CategoryPillIcon({ category }: { category: FoodCategory }) {
  if (category === "snacks") {
    return <Cookie className="size-4 sm:size-5" aria-hidden="true" />;
  }
  if (category === "beverage") {
    return <CupSoda className="size-4 sm:size-5" aria-hidden="true" />;
  }
  if (category === "dessert") {
    return <IceCreamCone className="size-4 sm:size-5" aria-hidden="true" />;
  }
  return <UtensilsCrossed className="size-4 sm:size-5" aria-hidden="true" />;
}

/**
 * Accessible native modal <dialog> for adding a new snack item validated with addFoodInput.
 */
export default function SnackFormDialog({
  open,
  onClose,
  onAdd,
}: SnackFormDialogProps) {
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

  function handleNativeClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  }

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
      onClose={handleNativeClose}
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
      className="m-auto w-[min(94vw,660px)] max-h-[90dvh] rounded-3xl border-2 border-paper-foreground/25 bg-paper p-0 text-paper-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {open && (
        <SnackFormContent
          key="add-snack"
          titleId={titleId}
          onRequestClose={() => dialogRef.current?.close()}
          onAdd={onAdd}
        />
      )}
    </dialog>
  );
}

function SnackFormContent({
  titleId,
  onRequestClose,
  onAdd,
}: {
  titleId: string;
  onRequestClose: () => void;
  onAdd: (payload: addFoodType) => void | Promise<void>;
}) {
  const baseId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<RawFormDraft>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<FormFieldKey, boolean>>
  >({});
  const [previewFailedUrl, setPreviewFailedUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  function clearSelectedFile() {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setSelectedFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
  }

  function handleFieldChange<K extends FormFieldKey>(
    field: K,
    nextValue: RawFormDraft[K],
  ) {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  }

  function handleFieldBlur(field: FormFieldKey) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const { errors: nextErrors } = parseDraftWithZod(values);
    setErrors((prev) => ({
      ...prev,
      [field]: nextErrors[field],
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { data, errors: validationErrors } = parseDraftWithZod(values);
    setErrors(validationErrors);
    setTouched({
      name: true,
      description: true,
      price: true,
      serves: true,
      imageUrl: true,
    });

    const firstErrorKey = Object.keys(validationErrors)[0] as
      | FormFieldKey
      | undefined;

    if (firstErrorKey || !data) {
      if (firstErrorKey) {
        document.getElementById(`${baseId}-${firstErrorKey}`)?.focus();
      }
      return;
    }

    setSubmitting(true);
    try {
      let FinalImageUrl = data.imageUrl;
      if (selectedFile) {
        FinalImageUrl = await uploadToCloudinary(selectedFile, "food");
      }
      await onAdd({ ...data, imageUrl: FinalImageUrl });
    } finally {
      setSubmitting(false);
    }
  }

  const trimmedPreviewUrl = values.imageUrl.trim();
  const activePreviewSrc =
    localPreviewUrl ||
    (trimmedPreviewUrl && previewFailedUrl !== trimmedPreviewUrl
      ? trimmedPreviewUrl
      : null);

  return (
    <div className="flex max-h-[90dvh] flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-paper-line px-5 py-4 sm:px-7 sm:py-5 dark:border-zinc-800">
        <div>
          <h1
            id={titleId}
            className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight"
          >
            Add new snack
          </h1>
          <p className="mt-0.5 text-sm sm:text-base text-paper-muted dark:text-zinc-400">
            Create a menu item that appears during station bookings.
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

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
      >
        {/* Preview + Name Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl border border-paper-line bg-paper-track sm:h-28 sm:w-36 dark:border-zinc-700 dark:bg-zinc-800">
            {activePreviewSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePreviewSrc}
                alt={values.name || "Snack preview"}
                onError={() => {
                  if (!localPreviewUrl && trimmedPreviewUrl) {
                    setPreviewFailedUrl(trimmedPreviewUrl);
                  }
                }}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-paper-muted dark:text-zinc-500">
                <div className="flex flex-col items-center gap-1 text-xs font-semibold">
                  <ChefHat className="size-7" aria-hidden="true" />
                  <span>No photo</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex-1">
            <label
              htmlFor={`${baseId}-name`}
              className="block text-sm sm:text-base font-bold"
            >
              Item name <span className="text-red-600">*</span>
            </label>
            <input
              id={`${baseId}-name`}
              name="name"
              type="text"
              autoFocus
              required
              minLength={2}
              maxLength={100}
              value={values.name}
              onChange={(e) => handleFieldChange("name", e.target.value)}
              onBlur={() => handleFieldBlur("name")}
              aria-invalid={Boolean(touched.name && errors.name)}
              aria-describedby={errors.name ? `${baseId}-name-err` : undefined}
              placeholder="e.g. Peri Peri Loaded Fries"
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-medium text-foreground transition-colors focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {touched.name && errors.name && (
              <p
                id={`${baseId}-name-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.name}
              </p>
            )}
          </div>
        </div>

        {/* Category Selector */}
        <fieldset>
          <legend className="text-sm sm:text-base font-bold">
            Category <span className="text-red-600">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CATEGORY_OPTIONS.map((option) => {
              const selected = values.category === option.value;
              return (
                <label
                  key={option.value}
                  htmlFor={`${baseId}-cat-${option.value}`}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-sm sm:text-base font-bold transition-all select-none",
                    selected
                      ? "border-accent-foreground bg-accent text-accent-foreground shadow-[0_3px_0_var(--accent-foreground)]"
                      : "border-paper-line bg-paper-track text-paper-foreground hover:border-paper-foreground/40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-600",
                  )}
                >
                  <input
                    id={`${baseId}-cat-${option.value}`}
                    type="radio"
                    name="category"
                    value={option.value}
                    checked={selected}
                    onChange={() => handleFieldChange("category", option.value)}
                    className="sr-only"
                  />
                  <CategoryPillIcon category={option.value} />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Price & Serves */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${baseId}-price`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <IndianRupee className="size-4" aria-hidden="true" />
              <span>
                Price (₹) <span className="text-red-600">*</span>
              </span>
            </label>
            <input
              id={`${baseId}-price`}
              name="price"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              required
              value={values.price}
              onChange={(e) => handleFieldChange("price", e.target.value)}
              onBlur={() => handleFieldBlur("price")}
              aria-invalid={Boolean(touched.price && errors.price)}
              aria-describedby={
                errors.price ? `${baseId}-price-err` : undefined
              }
              placeholder="149"
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-semibold tabular-nums text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {touched.price && errors.price && (
              <p
                id={`${baseId}-price-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.price}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${baseId}-serves`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <Users className="size-4" aria-hidden="true" />
              <span>
                Serves <span className="text-red-600">*</span>
              </span>
            </label>
            <input
              id={`${baseId}-serves`}
              name="serves"
              type="number"
              inputMode="numeric"
              min={1}
              step="1"
              required
              value={values.serves}
              onChange={(e) => handleFieldChange("serves", e.target.value)}
              onBlur={() => handleFieldBlur("serves")}
              aria-invalid={Boolean(touched.serves && errors.serves)}
              aria-describedby={
                errors.serves ? `${baseId}-serves-err` : undefined
              }
              placeholder="1"
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-semibold tabular-nums text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {touched.serves && errors.serves && (
              <p
                id={`${baseId}-serves-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.serves}
              </p>
            )}
          </div>
        </div>

        {/* Description (nullable in schema) */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`${baseId}-description`}
              className="block text-sm sm:text-base font-bold"
            >
              Description (optional)
            </label>
            <span
              className={cn(
                "text-xs sm:text-sm font-semibold tabular-nums",
                values.description.length > 110
                  ? "text-red-600 dark:text-red-400"
                  : "text-paper-muted dark:text-zinc-400",
              )}
            >
              {values.description.length}/110
            </span>
          </div>
          <textarea
            id={`${baseId}-description`}
            name="description"
            rows={2}
            maxLength={110}
            value={values.description}
            onChange={(e) => handleFieldChange("description", e.target.value)}
            onBlur={() => handleFieldBlur("description")}
            aria-invalid={Boolean(touched.description && errors.description)}
            aria-describedby={
              errors.description ? `${baseId}-desc-err` : undefined
            }
            placeholder="Crispy fries tossed with house peri-peri dust and cheese dip"
            className="mt-1.5 w-full rounded-xl border-2 border-paper-line bg-background px-4 py-3 text-base font-medium text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
          />
          {touched.description && errors.description && (
            <p
              id={`${baseId}-desc-err`}
              className="mt-1 text-sm font-semibold text-red-600 dark:text-red-400"
            >
              {errors.description}
            </p>
          )}
        </div>

        {/* Upload Image File or Paste URL */}
        <div className="space-y-3">
          <div>
            <label
              htmlFor={`${baseId}-file`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <Upload className="size-4" aria-hidden="true" />
              <span>Upload photo (optional)</span>
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                id={`${baseId}-file`}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-paper-line bg-paper-track px-4 py-2 text-sm sm:text-base font-bold text-paper-foreground transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-accent dark:hover:bg-accent dark:hover:text-accent-foreground"
              >
                <Upload className="size-4" aria-hidden="true" />
                <span>{selectedFile ? "Change photo" : "Choose image file"}</span>
              </button>

              {selectedFile && (
                <div className="inline-flex max-w-full items-center gap-2 rounded-xl border border-paper-line bg-paper-track/70 px-3 py-1.5 text-sm font-semibold dark:border-zinc-700 dark:bg-zinc-800">
                  <span className="max-w-44 truncate">{selectedFile.name}</span>
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    aria-label="Remove selected image file"
                    className="cursor-pointer rounded-md p-0.5 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-imageUrl`}
              className="flex items-center gap-1.5 text-sm sm:text-base font-bold"
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              <span>Or paste image URL (optional)</span>
            </label>
            <input
              id={`${baseId}-imageUrl`}
              name="imageUrl"
              type="url"
              value={values.imageUrl}
              onChange={(e) => {
                setPreviewFailedUrl(null);
                if (selectedFile) clearSelectedFile();
                handleFieldChange("imageUrl", e.target.value);
              }}
              onBlur={() => handleFieldBlur("imageUrl")}
              aria-invalid={Boolean(touched.imageUrl && errors.imageUrl)}
              aria-describedby={
                errors.imageUrl ? `${baseId}-img-err` : `${baseId}-img-hint`
              }
              placeholder="https://images.pexels.com/photos/..."
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-paper-line bg-background px-4 text-base font-medium text-foreground focus:border-accent focus:outline-none aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-950"
            />
            {touched.imageUrl && errors.imageUrl && (
              <p
                id={`${baseId}-img-err`}
                className="mt-1.5 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {errors.imageUrl}
              </p>
            )}
            <div
              id={`${baseId}-img-hint`}
              className="mt-2 flex flex-wrap items-center gap-2"
            >
              <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-paper-muted dark:text-zinc-400">
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Quick photo:</span>
              </span>
              {SAMPLE_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPreviewFailedUrl(null);
                    clearSelectedFile();
                    handleFieldChange("imageUrl", preset.url);
                  }}
                  className="cursor-pointer rounded-lg border border-paper-line bg-paper-track px-2.5 py-1 text-xs sm:text-sm font-semibold transition-colors hover:border-accent-foreground hover:bg-accent hover:text-accent-foreground dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-accent dark:hover:text-accent-foreground"
                >
                  {preset.label}
                </button>
              ))}
              {(values.imageUrl || selectedFile) && (
                <button
                  type="button"
                  onClick={() => {
                    clearSelectedFile();
                    handleFieldChange("imageUrl", "");
                  }}
                  className="cursor-pointer rounded-lg px-2 py-1 text-xs sm:text-sm font-semibold text-red-600 hover:underline dark:text-red-400"
                >
                  Clear photo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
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
            className="min-h-12 cursor-pointer rounded-xl border-2 border-accent-foreground bg-accent px-6 py-2.5 text-base font-extrabold text-accent-foreground shadow-[0_4px_0_var(--accent-foreground)] transition-transform active:translate-y-0.5 active:shadow-[0_1px_0_var(--accent-foreground)] disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add to menu"}
          </button>
        </div>
      </form>
    </div>
  );
}
