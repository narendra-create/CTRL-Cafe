import type { Metadata } from "next";
import {
  LegalDocument,
  type LegalHighlight,
  type LegalSection,
} from "@/app/(public)/_components/LegalDocument";

export const metadata: Metadata = {
  title: "Privacy Policy | CTRL-CAFE",
  description:
    "How CTRL-CAFE collects, uses, stores, and protects your account, booking, and payment information.",
};

const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL &&
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL !== "PlaceHolder"
    ? process.env.NEXT_PUBLIC_SUPPORT_EMAIL
    : null;

const SUMMARY_FACTS: readonly LegalHighlight[] = [
  {
    label: "What We Store",
    value: "Profile, bookings & rewards",
  },
  {
    label: "Payments",
    value: "Handled by Razorpay",
  },
  {
    label: "Your Control",
    value: "Update or delete in Settings",
  },
];

const PRIVACY_SECTIONS: readonly LegalSection[] = [
  {
    id: "overview",
    title: "What This Policy Covers",
    paragraphs: [
      "CTRL-CAFE respects your privacy and collects only the data required to run online station bookings, snack orders, QR check-ins, and the CTRL Rewards program.",
      "This Privacy Policy explains what information is collected when you use our website or visit the lounge, why we use it, and how you can manage or delete your account.",
    ],
  },
  {
    id: "data-we-collect",
    title: "Information You Provide",
    paragraphs: [
      "When you sign up, update your profile, or reserve a station, CTRL-CAFE stores only the operational details needed for your session:",
    ],
    bullets: [
      "Account details: email address, authentication provider metadata (Email/Password, Google, or Discord), and verification timestamps.",
      "Profile details: full name, 10-digit phone number, optional date of birth, gender, and optional avatar image.",
      "Booking & snack records: selected devices and stations, start/end times, player counts, snack items, QR ticket IDs, reward points, and redeem codes.",
      "Walk-in counter bookings: guest name and phone number when a session is registered offline by lounge staff.",
    ],
  },
  {
    id: "technical-data",
    title: "Sessions, Cookies & Technical Logs",
    paragraphs: [
      "We use essential authentication cookies to keep you signed in across protected pages like Dashboard, Bookings, Rewards, and Settings.",
      "When you request verification codes, check redeem codes, or hold stations, short-lived rate-limit keys (tied to your user ID and request IP address) and server error logs help prevent abuse, duplicate holds, and payment tampering.",
    ],
  },
  {
    id: "how-we-use-data",
    title: "How We Use Your Information",
    paragraphs: [
      "CTRL-CAFE uses your data strictly to deliver and secure the booking lounge experience. We never sell or rent player data to advertisers.",
    ],
    bullets: [
      "Reserve stations, enforce 5-minute checkout holds, and prevent double-bookings in real time.",
      "Deliver one-time email verification codes and confirm paid bookings.",
      "Track earned CTRL points, generate 6-month redeem codes, and apply valid discounts at checkout.",
      "Verify QR passes at the front desk and support refund or scheduling requests.",
    ],
  },
  {
    id: "service-providers",
    title: "Third-Party Infrastructure",
    paragraphs: [
      "We rely on trusted service providers to run authentication, payments, emails, media storage, and caching. Each provider receives only the data required for its role:",
    ],
    highlights: [
      {
        label: "Supabase",
        value: "Auth sessions, PostgreSQL storage & live seat updates",
      },
      {
        label: "Razorpay",
        value: "Payment checkout; we store order/payment IDs, not card numbers",
      },
      {
        label: "Resend",
        value: "Transactional OTP and verification email delivery",
      },
      {
        label: "Cloudinary & Upstash",
        value: "Avatar/menu image hosting and rate-limit caching",
      },
    ],
  },
  {
    id: "retention-deletion",
    title: "Data Retention & Account Deletion",
    paragraphs: [
      "Your profile and booking records remain active while you use CTRL-CAFE so you can view booking history, QR passes, and reward balances.",
      "You can edit your profile information or request account deletion directly from your Settings page. Where required for accounting, tax compliance, or payment dispute resolution, minimal transaction references may be retained.",
    ],
  },
  {
    id: "security",
    title: "How We Protect Your Data",
    paragraphs: [
      "Database access is guarded by authenticated server checks and PostgreSQL row-level security policies so users can only view or modify their own profiles, bookings, and redeem codes.",
      "Always sign out on shared machines—especially public gaming rigs—and never share your password or OTP verification code with anyone.",
    ],
  },
  {
    id: "contact-updates",
    title: "Policy Updates & Contact",
    paragraphs: [
      "We may revise this Privacy Policy when new capabilities such as membership plans roll out. Any revision updates the date shown at the top of this page.",
      SUPPORT_EMAIL
        ? `To ask privacy questions or request help managing your account data, email ${SUPPORT_EMAIL} or speak with our lounge staff during operating hours.`
        : "To ask privacy questions or request help managing your account data, speak with our team at the CTRL-CAFE counter during lounge hours (Mon–Fri 10:00 AM–8:00 PM, Sat & Sun 9:00 AM–10:00 PM).",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Legal // Privacy"
      titleLead="Privacy"
      titleAccent="Policy"
      description="Plain-English details on what account, booking, and payment data CTRL-CAFE collects, why we need it, and how you stay in control."
      updatedLabel="Dec 2026"
      updatedIso="2026-12-28"
      navLabel="Privacy policy sections"
      summaryFacts={SUMMARY_FACTS}
      sections={PRIVACY_SECTIONS}
      companionHref="/terms"
      companionLabel="Terms & Conditions"
      ctaEyebrow="CTRL-CAFE // Policy"
      ctaTitle="Know the rules before you drop in."
      ctaBody="Review our booking, hold, reward, and lounge rules in our Terms & Conditions, or head straight to station booking."
    />
  );
}
