import {
  Herosection,
  HookSection,
  PopularSection,
  RewardsHomepageSection,
} from "@/app/_custom-components/ui-sections/Homepage-Sections";
import { getFreeSeatsCount } from "@/lib/controllers/bookingController";
import { getCurrentPoints } from "@/lib/controllers/profileController";
import { Suspense } from "react";

async function RewardsData() {
  const points = await getCurrentPoints();
  return <RewardsHomepageSection Points={points} />;
}
async function FreeSeats() {
  const count = await getFreeSeatsCount();
  return <Herosection freeSeatsCount={count.freeSeatsCount} />;
}

export default function Home() {
  return (
    <main className="pt-20 md:pt-25 pb-10 md:pb-5 overflow-hidden">
      <Suspense fallback={<Herosection />}>
        <FreeSeats />
      </Suspense>
      <HookSection />
      <PopularSection />
      <Suspense fallback={<RewardsHomepageSection Points={undefined} />}>
        <RewardsData />
      </Suspense>
    </main>
  );
}
