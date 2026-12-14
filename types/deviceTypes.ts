import { devices, gameStations } from "@/src/db/schema";
import type {
    addStationToDeviceInput,
    deviceAddInput,
    updateDeviceInput,
} from "@/lib/validations/deviceValidation";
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

export type StationActionResult = {
    success: boolean;
    message?: string;
};

export type ToggleStationMaintenanceResult = {
    success: boolean;
    message?: string;
    currentlyInMaintainance?: boolean;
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
        input: addStationToDeviceInput,
    ) => Promise<StationActionResult>;
    onDeleteStation?: (
        stationId: string,
    ) => Promise<StationActionResult>;
    onToggleStationMaintenance?: (
        stationId: string,
    ) => Promise<ToggleStationMaintenanceResult>;
}