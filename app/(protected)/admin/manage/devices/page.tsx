import type { Metadata } from "next";
import ManageDevicesClient from "./_components/ManageDevicesClient";
import { mockupDevicesWithStations } from "@/app/mockdata/deviceData";
import type { deviceAddInput, updateDeviceInput } from "@/lib/validations/deviceValidation";
import type { devices, gameStations } from "@/src/db/schema";
import type {
  AddStationInput,
  DeleteDeviceResult,
  DeleteStationInput,
  DeviceActionResult,
  ToggleStationMaintenanceInput,
} from "@/types/deviceTypes";

export const metadata: Metadata = {
  title: "Manage Devices · CTRL-CAFE",
  description:
    "Manage lounge devices, stations, hourly pricing, and maintenance availability.",
};

export default async function ManageDevicesPage() {
  // --todo: replace mock data with await getDevices() from "@/lib/controllers/deviceController"
  // --placeholder: mock devices matching DeviceWithStations[] shape
  const initialDevices = mockupDevicesWithStations;

  async function handleAddDevice(
    input: deviceAddInput,
  ): Promise<DeviceActionResult<typeof devices.$inferSelect>> {
    "use server";
    // --todo: call addDevice(input) from "@/lib/controllers/deviceController" and revalidatePath("/admin/manage/devices")
    void input;
    return { success: false, message: "Not implemented" }; // --placeholder
  }

  async function handleUpdateDevice(
    input: updateDeviceInput,
  ): Promise<DeviceActionResult<typeof devices.$inferSelect>> {
    "use server";
    // --todo: call updateDevice(input) from "@/lib/controllers/deviceController" and revalidatePath("/admin/manage/devices")
    void input;
    return { success: false, message: "Not implemented" }; // --placeholder
  }

  async function handleDeleteDevice(id: string): Promise<DeleteDeviceResult> {
    "use server";
    // --todo: call deleteDevice(id) from "@/lib/controllers/deviceController" and revalidatePath("/admin/manage/devices")
    void id;
    return { success: false, message: "Not implemented" }; // --placeholder
  }

  async function handleAddStation(
    input: AddStationInput,
  ): Promise<DeviceActionResult<typeof gameStations.$inferSelect>> {
    "use server";
    // --todo: call your new addStation(input) controller function and revalidatePath("/admin/manage/devices")
    void input;
    return { success: false, message: "Not implemented" }; // --placeholder
  }

  async function handleDeleteStation(
    input: DeleteStationInput,
  ): Promise<DeviceActionResult<{ deletedStationId?: string }>> {
    "use server";
    // --todo: call your new deleteStation(input) controller function and revalidatePath("/admin/manage/devices")
    void input;
    return { success: false, message: "Not implemented" }; // --placeholder
  }

  async function handleToggleStationMaintenance(
    input: ToggleStationMaintenanceInput,
  ): Promise<DeviceActionResult<typeof gameStations.$inferSelect>> {
    "use server";
    // --todo: call your new toggleStationMaintenance(input) controller function and revalidatePath("/admin/manage/devices")
    void input;
    return { success: false, message: "Not implemented" }; // --placeholder
  }

  return (
    <ManageDevicesClient
      initialDevices={initialDevices}
      onAddDevice={handleAddDevice}
      onUpdateDevice={handleUpdateDevice}
      onDeleteDevice={handleDeleteDevice}
      onAddStation={handleAddStation}
      onDeleteStation={handleDeleteStation}
      onToggleStationMaintenance={handleToggleStationMaintenance}
    />
  );
}
