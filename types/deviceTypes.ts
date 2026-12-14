import { devices, gameStations } from "@/src/db/schema";
import type { deviceAddInput, updateDeviceInput } from "@/lib/validations/deviceValidation";
import type { DeviceType } from "@/types/bookingTypes";

export type deviceCardType = {
    id: string;
    name: string;
    imageUrl: string;
    isNewDevice: boolean;
    units: string | number;
};

export type shortDeviceDetailsType = {
    id: string;
    name: string;
    type: DeviceType;
    stationsCount?: number;
    installedGamesCount?: number;
};

export type shortDeviceCardProps = {
    isSelected: boolean;
    onClick: (id: string) => void;
    deviceDetails: shortDeviceDetailsType;
    disabled?: boolean;
    action?: "link" | "unlink";
};

export type getDeviceInputType = {
    startTime?: string | Date;
    endTime?: string | Date;
}

export type StationWithStatus = typeof gameStations.$inferSelect & {
    isBooked: boolean;
};

export type DeviceWithStations = typeof devices.$inferSelect & {
    game_stations: Array<StationWithStatus>;
};

export type DeviceCategory = typeof devices.$inferSelect.type;

export type DeviceStatusKind = "live" | "partly_live" | "off" | "empty";

export type DeviceActionResult<T = undefined> = {
    success: boolean;
    message?: string;
    data?: T;
};

export type DeleteDeviceResult = {
    success: boolean;
    message?: string;
    deletedDeviceId?: string;
};

export type AddStationInput = {
    deviceId: string;
    frontendLabel: string;
    isActive?: boolean;
};

export type DeleteStationInput = {
    deviceId: string;
    stationId: string;
};

export type ToggleStationMaintenanceInput = {
    deviceId: string;
    stationId: string;
    isActive: boolean;
};

export interface ManageDevicesClientProps {
    initialDevices: DeviceWithStations[];
    onAddDevice?: (
        input: deviceAddInput,
    ) => Promise<DeviceActionResult<typeof devices.$inferSelect>>;
    onUpdateDevice?: (
        input: updateDeviceInput,
    ) => Promise<DeviceActionResult<typeof devices.$inferSelect>>;
    onDeleteDevice?: (id: string) => Promise<DeleteDeviceResult>;
    onAddStation?: (
        input: AddStationInput,
    ) => Promise<DeviceActionResult<typeof gameStations.$inferSelect>>;
    onDeleteStation?: (
        input: DeleteStationInput,
    ) => Promise<DeviceActionResult<{ deletedStationId?: string }>>;
    onToggleStationMaintenance?: (
        input: ToggleStationMaintenanceInput,
    ) => Promise<DeviceActionResult<typeof gameStations.$inferSelect>>;
}