import type { Metadata } from "next";
import ManageSnacksClient from "./_components/ManageSnacksClient";
import { getFoodItems } from "@/lib/controllers/foodController";

export const metadata: Metadata = {
  title: "Manage Snacks · CTRL-CAFE",
  description:
    "Manage cafe snacks, food, beverages, desserts, pricing, and counter availability.",
};

export default async function ManageSnacksPage() {
  const result = await getFoodItems();
  const initialSnacks = result;

  return <ManageSnacksClient initialSnacks={initialSnacks} />;
}
