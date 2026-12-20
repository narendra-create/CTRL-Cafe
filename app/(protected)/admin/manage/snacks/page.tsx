import type { Metadata } from "next";
import ManageSnacksClient from "./_components/ManageSnacksClient";
import { getFoodItems } from "@/lib/controllers/foodController";
import { requireAdmin } from "@/lib/utils/helperFunctions";

export const metadata: Metadata = {
  title: "Manage Snacks · CTRL-CAFE",
  description:
    "Manage cafe snacks, food, beverages, desserts, pricing, and counter availability.",
};

export default async function ManageSnacksPage() {
  // --protected-check
  await requireAdmin();
  const result = await getFoodItems();
  const initialSnacks = result;

  return <ManageSnacksClient initialSnacks={initialSnacks} />;
}
