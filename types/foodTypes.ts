import type { FoodCardProps } from "@/app/_custom-components/cards/FoodCard";
import { foodCategoryEnum, foodItems } from "@/src/db/schema";

import type { addFoodType } from "@/lib/validations/foodValidation";

export type { FoodCardProps, addFoodType };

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
