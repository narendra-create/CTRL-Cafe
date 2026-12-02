import { redirect } from "next/navigation";
import AdminDashboard from "@/app/(protected)/Dashboard/_components/AdminDashboard";
import UserDashboard from "@/app/(protected)/Dashboard/_components/UserDashboard";
import { createClient } from "@/lib/supabase/serverClient";
import {
  createWalkInBooking,
  getOngoingSessions,
  getUpcomingBookingsAdmin,
} from "@/lib/controllers/bookingController";
import { getDevices } from "@/lib/controllers/deviceController";
import { AdminQuickLinkItem } from "@/types/dashboardTypes";
import { offlineBookingInput } from "@/lib/validations/bookingValidation";
import { toast } from "@/components/ui/toast";
import { checkRedeemCode } from "@/lib/actions/rewardActions";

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
    const [upcomingbookings, deviceresult, onGoingSessionsResult] =
      await Promise.all([
        getUpcomingBookingsAdmin(),
        getDevices(),
        getOngoingSessions(),
      ]);
    const upcomingBookings = upcomingbookings.data ?? [];
    const { data: DeviceList = [] } = deviceresult;
    const ongoingSessions = onGoingSessionsResult.sessions;
    const QuickLinks: AdminQuickLinkItem[] = [
      {
        id: "devices",
        title: "Manage devices",
        description: "Add or edit stations",
        href: "/admin/manage/devices",
      },
      {
        id: "snacks",
        title: "Manage snacks",
        description: "Menu and stock",
        href: "/admin/manage/snacks",
      },
      {
        id: "games",
        title: "Manage games",
        description: "Game library",
        href: "/admin/manage/games",
      },
    ];
    const handleCheckRedeemCode = async (code: string) => {
      "use server";
      const result = await checkRedeemCode(code);
      return result;
    };
    const handleCheckSlots = async (
      startTime: Date | string,
      endTime?: Date | string,
    ) => {
      "use server";
      const result = await getDevices({ startTime, endTime });
      return result;
    };
    return (
      <AdminDashboard
        upcomingBookings={upcomingBookings}
        devices={DeviceList}
        quickLinks={QuickLinks}
        scanHref="/admin/ScanTicket"
        onCreateWalkInBooking={createWalkInBooking}
        onCheckRedeemCode={handleCheckRedeemCode}
        onCheckSlots={handleCheckSlots}
        ongoingSessions={ongoingSessions}
      />
    );
  }

  if (user.app_metadata && user.app_metadata.account_type === "user") {
    return <UserDashboard />;
  }
  redirect("/auth/register");
}
