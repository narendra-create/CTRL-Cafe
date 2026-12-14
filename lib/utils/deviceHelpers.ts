import type {
  DeviceCategory,
  DeviceStatusKind,
  DeviceWithStations,
} from "@/types/deviceTypes";

export const DEVICE_TYPE_META: Record<
  DeviceCategory,
  { label: string; imageUrl: string }
> = {
  console: {
    label: "Console",
    imageUrl: "/console-cutout.webp",
  },
  pc: {
    label: "PC",
    imageUrl: "/pc-cutout.webp",
  },
  vr: {
    label: "VR",
    imageUrl: "/vr-cutout.webp",
  },
  arcade: {
    label: "Arcade",
    imageUrl: "/arcade-cutout.webp",
  },
};

export const DEVICE_STATUS_META: Record<
  DeviceStatusKind,
  { label: string }
> = {
  live: { label: "Live" },
  partly_live: { label: "Partly live" },
  off: { label: "Off" },
  empty: { label: "No stations" },
};

/**
 * Computes live vs maintenance station counts and overall status for a device.
 */
export function getDeviceStats(device: DeviceWithStations): {
  status: DeviceStatusKind;
  totalCount: number;
  liveCount: number;
  maintenanceCount: number;
} {
  const totalCount = device.game_stations.length;
  if (totalCount === 0) {
    return {
      status: "empty",
      totalCount: 0,
      liveCount: 0,
      maintenanceCount: 0,
    };
  }

  const liveCount = device.game_stations.filter((s) => s.isActive).length;
  const maintenanceCount = totalCount - liveCount;

  if (liveCount === 0) {
    return { status: "off", totalCount, liveCount, maintenanceCount };
  }
  if (liveCount < totalCount) {
    return { status: "partly_live", totalCount, liveCount, maintenanceCount };
  }
  return { status: "live", totalCount, liveCount, maintenanceCount };
}

/**
 * Formats player limit and hourly rate into a concise readable summary.
 */
export function formatDeviceRateSummary(device: DeviceWithStations): string {
  const playersText =
    device.maxPlayers > 1 ? `Up to ${device.maxPlayers} players` : "1 player";
  const rateNumber = Number(device.hourlyRate) || 0;
  const rateText = `₹${rateNumber.toLocaleString("en-IN")}/hr${device.maxPlayers > 1 ? " each" : ""}`;
  return `${playersText} · ${rateText}`;
}
