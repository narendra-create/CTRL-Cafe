import { redirect } from "next/navigation";
import SnacksClient from "./SnacksClient";
import { requireAuth } from "@/lib/utils/helperFunctions";

export default async function SnacksPage({
  searchParams,
}: {
  searchParams: Promise<{ bookingId?: string | string[] }>;
}) {
  // --protected-check
  await requireAuth();
  const { bookingId } = await searchParams;

  if (typeof bookingId !== "string" || !bookingId.trim()) {
    redirect("/book");
  }

  return <SnacksClient />;
}
