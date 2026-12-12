import { devices, gameStations } from "@/src/db/schema";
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