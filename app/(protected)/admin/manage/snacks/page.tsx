import type { Metadata } from "next";
import ManageSnacksClient from "./_components/ManageSnacksClient";

export const metadata: Metadata = {
  title: "Manage Snacks · CTRL-CAFE",
  description:
    "Manage café snacks, food, beverages, desserts, pricing, and counter availability.",
};

export default function ManageSnacksPage() {
  return <ManageSnacksClient />;
}
