import type { FoodCardProps } from "@/app/custom-components/cards/FoodCard";
import { foodCategoryEnum, foodItems } from "@/src/db/schema";

export type { FoodCardProps };

export type FoodItemSelect = typeof foodItems.$inferSelect;
export type FoodItemInsert = typeof foodItems.$inferInsert;

export type FoodCategory = (typeof foodCategoryEnum.enumValues)[number];
export type SnackCategoryFilter = "all" | FoodCategory;
export type SnackAvailabilityFilter = "all" | "available" | "sold_out";
export type SnackSortOption =
  | "name_asc"
  | "price_asc"
  | "price_desc"
  | "serves_desc"
  | "newest";
export type SnackViewMode = "list" | "grid";

export interface SnackFormValues {
  name: string;
  description: string;
  price: string;
  serves: string;
  category: FoodCategory;
  imageUrl: string;
  isAvailable: boolean;
}

export type SnackFormErrors = Partial<Record<keyof SnackFormValues, string>>;

export type SnackStatIconKey = "total" | "available" | "sold_out" | "avg_price";
export type SnackStatTone = "default" | "accent" | "success" | "danger";

export interface SnackStatCardProps {
  id: string;
  label: string;
  value: string | number;
  subtitle: string;
  iconKey: SnackStatIconKey;
  tone?: SnackStatTone;
  active?: boolean;
  onClick?: () => void;
}

export interface AdminSnackCardProps {
  item: FoodItemSelect;
  viewMode?: SnackViewMode;
  isConfirmingDelete?: boolean;
  onToggleAvailability: (id: string, nextAvailable: boolean) => void;
  onEdit: (item: FoodItemSelect) => void;
  onRequestDelete: (id: string) => void;
}
