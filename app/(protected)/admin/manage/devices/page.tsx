import type { Metadata } from "next";
import ManageDevicesClient from "./_components/ManageDevicesClient";
import type {
  addStationToDeviceInput,
  deviceAddInput,
  updateDeviceInput,
} from "@/lib/validations/deviceValidation";
import type { devices } from "@/src/db/schema";
import type {
  DeleteDeviceResult,
  DeviceActionResult,
  StationActionResult,
  ToggleStationMaintenanceResult,
} from "@/types/deviceTypes";
import {
  addDevice,
  addStationToDevice,
  deleteDevice,
  deleteStation,
  getDevices,
  toggleStationMaintainance,
  updateDevice,
} from "@/lib/controllers/deviceController";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/utils/helperFunctions";

export const metadata: Metadata = {
  title: "Manage Devices · CTRL-CAFE",
  description:
    "Manage lounge devices, stations, hourly pricing, and maintenance availability.",
};

export default async function ManageDevicesPage() {
  // --protected-check
  await requireAdmin();
  const result = await getDevices();
  const devicesData = result.success ? result.data! : [];

  async function handleAddDevice(
    input: deviceAddInput,
  ): Promise<DeviceActionResult<typeof devices.$inferSelect>> {
    "use server";
    const result = await addDevice(input);
    if (!result.success) {
      return {
        success: false,
        message: result.message!,
      };
    }
    revalidatePath("/admin/manage/devices");
    return {
      success: true,
    };
  }

  async function handleUpdateDevice(
    input: updateDeviceInput,
  ): Promise<DeviceActionResult<typeof devices.$inferSelect>> {
    "use server";
    const result = await updateDevice(input);
    if (!result.success && !result.data) {
      return {
        success: false,
        message: result.message!,
      };
    }
    revalidatePath("/admin/manage/devices");
    return { success: true, data: result.data };
  }

  async function handleDeleteDevice(id: string): Promise<DeleteDeviceResult> {
    "use server";
    const result = await deleteDevice(id);
    if (!result.success) {
      return {
        success: false,
        message: result.message,
      };
    }
    revalidatePath("/admin/manage/devices");
    return { success: true, deletedDeviceId: result.deletedDeviceId };
  }

  async function handleAddStation(
    input: addStationToDeviceInput,
  ): Promise<StationActionResult> {
    "use server";
    const result = await addStationToDevice({
      deviceId: input.deviceId,
      frontendLabel: input.frontendLabel,
      maintainance: input.maintainance,
    });
    if (!result.success) {
      return {
        success: false,
        message: result.message!,
      };
    }
    revalidatePath("/admin/manage/devices");
    return { success: true };
  }

  async function handleDeleteStation(
    stationId: string,
  ): Promise<StationActionResult> {
    "use server";
    const result = await deleteStation(stationId);
    if (!result.success) {
      return {
        success: false,
        message: result.message!,
      };
    }
    revalidatePath("/admin/manage/devices");
    return { success: true };
  }

  async function handleToggleStationMaintenance(
    stationId: string,
  ): Promise<ToggleStationMaintenanceResult> {
    "use server";
    const result = await toggleStationMaintainance(stationId);
    if (!result.success) {
      return {
        success: false,
        message: result.message!,
      };
    }
    revalidatePath("/admin/manage/devices");
    return {
      success: true,
      currentlyInMaintainance: result.currentlyInMaintainance!,
    };
  }

  return (
    <ManageDevicesClient
      initialDevices={devicesData}
      onAddDevice={handleAddDevice}
      onUpdateDevice={handleUpdateDevice}
      onDeleteDevice={handleDeleteDevice}
      onAddStation={handleAddStation}
      onDeleteStation={handleDeleteStation}
      onToggleStationMaintenance={handleToggleStationMaintenance}
    />
  );
}
