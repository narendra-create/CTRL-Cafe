import { availableGames, devices } from "@/src/db/schema";

export type DeviceWithInstalledGames = {
    id: string;
    deviceName: string;
    type: (typeof devices.$inferSelect)["type"]; // "console" | "pc" | "arcade" | "vr"
    supportsFiltering: boolean | null;
    installedGames: Array<{
        id: string;
        rawgGameId: string | null;
    }>;
};

export type DeviceWithSupportedGames = {
    id: string;
    deviceName: string;
    type: (typeof devices.$inferSelect)["type"];
    hourlyRate: string;
    supportedGames: Array<typeof availableGames.$inferSelect>;
};

export type gameCardProps = {
    id?: string;
    gameApiId?: string;
    name: string;
    imageUrl: string;
    genre: string[];
    rating: number;
    releaseYear: string | null;
    parentPlatforms: string[];
    platforms: string[];
};