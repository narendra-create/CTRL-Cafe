import React from "react";
import type { Metadata } from "next";
import ReviewClient from "./ReviewClient";
import { redirect } from "next/navigation";
import { cancelBooking } from "@/lib/controllers/bookingController";
import { getCurrentPoints } from "@/lib/controllers/profileController";
import {
  storedDateAndTimeKey,
  storedDevicesKey,
  storedFoodItemsKey,
} from "@/app/book/Book-page-contaxt";
import { requireAuth } from "@/lib/utils/helperFunctions";

export const metadata: Metadata = {
  title: "Review Your Booking | CTRL-CAFE",
  description:
    "Review your gaming stations, reserved time slot, and snack orders before completing your payment at CTRL-CAFE.",
};

type Props = {
  searchParams: Promise<{
    bookingId?: string;
  }>;
};

export default async function ReviewPage({ searchParams }: Props) {
  // --protected-check
  await requireAuth();
  const { bookingId } = await searchParams;
  if (!bookingId) {
    return redirect("/book");
  }
  const result = await getCurrentPoints();
  const currentPoints = result ?? 0;

  async function handleCancelBooking(bookingId: string) {
    "use server";
    try {
      const result = await cancelBooking(bookingId);
      if (!result.success) {
        return {
          success: false,
          message: result.message!,
        };
      }
      localStorage.removeItem(storedDevicesKey);
      localStorage.removeItem(storedDateAndTimeKey);
      localStorage.removeItem(storedFoodItemsKey);
      return result;
    } catch (err) {
      console.error("[handlecancelBooking]: ", err);
      return {
        success: false,
        message: "Something Went Wrong",
      };
    }
  }

  return (
    <ReviewClient
      bookingId={bookingId}
      onCancel={handleCancelBooking}
      currentPoints={currentPoints}
    />
  );
}
