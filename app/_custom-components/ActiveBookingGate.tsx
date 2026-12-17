import ActiveBookingPopup from "@/app/_custom-components/ActiveBookingClient";
import { createClient } from "@/lib/supabase/serverClient";

export default async function ActiveBookingGate() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  return <ActiveBookingPopup />;
}
