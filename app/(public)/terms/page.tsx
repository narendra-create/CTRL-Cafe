import type { Metadata } from "next";
import {
  LegalDocument,
  type LegalHighlight,
  type LegalSection,
} from "@/app/(public)/_components/LegalDocument";

export const metadata: Metadata = {
  title: "Terms & Conditions | CTRL-CAFE",
  description:
    "Rules for station bookings, seat holds, payments, CTRL rewards, and lounge conduct at CTRL-CAFE.",
};

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL &&
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL !== "PlaceHolder"
    ? process.env.NEXT_PUBLIC_SUPPORT_EMAIL
    : null;

const SUMMARY_FACTS: readonly LegalHighlight[] = [
  {
    label: "Applies To",
    value: "Bookings, Snacks & Rewards",
  },
  {
    label: "Seat Hold Window",
    value: "5 mins during checkout",
  },
  {
    label: "Lounge Hours",
    value: "Mon–Fri 10–8 · Sat–Sun 9–10",
  },
];

const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance & Eligibility",
    paragraphs: [
      "By creating an account, reserving a gaming station, ordering snacks, or visiting CTRL-CAFE in person, you agree to follow these Terms & Conditions alongside our Privacy Policy.",
      "You must provide accurate information when signing up or booking at the counter. Players under the applicable age of majority should only register and book sessions with a parent or legal guardian's consent.",
    ],
  },
  {
    id: "accounts",
    title: "Accounts & Access",
    paragraphs: [
      "CTRL-CAFE supports sign-in through email and password (verified via one-time email passcodes) as well as supported third-party login providers such as Google and Discord.",
    ],
    bullets: [
      "Keep your login credentials and one-time verification codes private—CTRL-CAFE staff will never ask for your password or OTP.",
      "Do not create duplicate accounts to bypass rate limits, hold restrictions, or reward rules.",
      "We reserve the right to suspend accounts involved in payment fraud, harassment, or intentional damage to lounge hardware.",
    ],
  },
  {
    id: "bookings-holds",
    title: "Station Bookings & 5-Minute Holds",
    paragraphs: [
      "Stations across PC, Console, Arcade, and VR zones are booked by date and time slot with a minimum session duration of 30 minutes. Availability updates in real time across active players and counter walk-ins.",
      "When you select stations and start checkout, CTRL-CAFE places a temporary 5-minute hold so you can choose snacks and finish payment. If payment is not completed before the hold timer expires, the hold releases automatically.",
    ],
    highlights: [
      {
        label: "Minimum Slot",
        value: "30 minutes per booking",
      },
      {
        label: "Checkout Hold",
        value: "5 minutes before auto-release",
      },
      {
        label: "Check-In",
        value: "QR booking pass scanned at counter",
      },
      {
        label: "Booking Modes",
        value: "Online reservations & walk-in counter",
      },
    ],
  },
  {
    id: "pricing-payments",
    title: "Pricing, Snacks & Payments",
    paragraphs: [
      "Hourly station rates, extra controller/player fees, and snack or beverage totals are displayed in Indian Rupees (₹) during booking review before payment.",
      "Online checkouts are processed through Razorpay. Walk-in bookings made at the lounge counter may be settled via cash, counter UPI, or eligible CTRL redeem codes. Membership plans shown on our Plans page are not yet active and will carry separate terms once launched.",
    ],
  },
  {
    id: "cancellations-refunds",
    title: "Cancellations, Late Arrivals & Refunds",
    paragraphs: [
      "Unpaid held or pending bookings can be cancelled before checkout completion without charge. Once a booking is confirmed, please arrive a few minutes early—late arrival does not extend your reserved end time when subsequent sessions are scheduled.",
      "If a confirmed station is unavailable due to hardware maintenance, power failure, or a verified duplicate payment capture, CTRL-CAFE will either reassign an equivalent station or process a refund to the original Razorpay payment method within standard gateway settlement timelines.",
    ],
  },
  {
    id: "rewards",
    title: "CTRL Points & Redeem Codes",
    paragraphs: [
      "Eligible confirmed bookings earn 10 CTRL points toward your account balance. Once you reach 65 points, you can generate a redeem code inside your Rewards dashboard.",
    ],
    bullets: [
      "Redeem codes remain valid for 6 months from generation unless used or expired earlier.",
      "Codes apply strictly at booking checkout up to their remaining code balance and carry no cash-out value.",
      "Cancelled or fraudulent bookings do not retain reward points.",
    ],
  },
  {
    id: "lounge-conduct",
    title: "Lounge Conduct & Hardware Care",
    paragraphs: [
      "CTRL-CAFE is built for focused play and friendly competition. Everyone in the lounge is expected to keep peripherals, headsets, controllers, and seating in clean working order.",
    ],
    bullets: [
      "Do not install unauthorized software, cheats, overlays, or tamper with station network or OS settings.",
      "Keep food and drinks clear of keyboards, mice, consoles, and VR headsets to avoid spill damage.",
      "Intentional hardware damage, disruptive behavior, or refusal to vacate an ended slot may result in immediate removal without refund.",
    ],
  },
  {
    id: "updates-contact",
    title: "Changes & Support",
    paragraphs: [
      "We may update station pricing, game catalogs, snack availability, or these Terms from time to time. Continued bookings after an update mean you accept the revised Terms.",
      SUPPORT_EMAIL
        ? `For booking questions, refund checks, or feedback, contact our lounge team at ${SUPPORT_EMAIL} or speak with the front desk during operating hours.`
        : "For booking questions, refund checks, or feedback, speak directly with our crew at the CTRL-CAFE counter during lounge hours (Mon–Fri 10:00 AM–8:00 PM, Sat & Sun 9:00 AM–10:00 PM).",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Legal // Terms"
      titleLead="Terms &"
      titleAccent="Conditions"
      description="Clear ground rules for booking gaming stations, holding seats, ordering snacks, earning CTRL points, and keeping the lounge fair for every squad."
      updatedLabel="Dec 2026"
      updatedIso="2026-12-28"
      navLabel="Terms and conditions sections"
      summaryFacts={SUMMARY_FACTS}
      sections={TERMS_SECTIONS}
      companionHref="/privacy"
      companionLabel="Privacy Policy"
      ctaEyebrow="CTRL-CAFE // Policy"
      ctaTitle="Ready to lock in your next session?"
      ctaBody="Read how we handle your account and booking data in our Privacy Policy, or jump straight into booking your station."
    />
  );
}
