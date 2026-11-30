import { redirect } from "next/navigation";
import AdminDashboard from "@/app/(protected)/Dashboard/_components/AdminDashboard";
import UserDashboard from "@/app/(protected)/Dashboard/_components/UserDashboard";
import { createClient } from "@/lib/supabase/serverClient";
import { getUpcomingBookingsAdmin } from "@/lib/controllers/bookingController";

export default async function DashboardPage() {
  const supabase = await createClient();
  const claims = await supabase.auth.getClaims();
  if (!claims.data) {
    return redirect("/auth/login");
  }
  const user = claims.data.claims;

  if (!user.app_metadata) {
    return <div>Please Log in again or contact admin</div>;
  }

  if (user.app_metadata && user.app_metadata.account_type === "admin") {
    const result = await getUpcomingBookingsAdmin();
    const upcomingBookings = result.data ?? [];
    return <AdminDashboard upcomingBookings={upcomingBookings} />;
  }

  if (user.app_metadata && user.app_metadata.account_type === "user") {
    return <UserDashboard />;
  }
  redirect("/auth/register");
}
