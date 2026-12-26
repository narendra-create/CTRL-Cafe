"use server";
import { db } from "@/src/index";
import { bookings, bookingStations, devices, gameStations } from "@/src/db/schema";
import { checkAccountType, isLoggedIn } from "@/lib/actions/authorizationCheck";
import { addStationToDeviceInput, addStationToDeviceSchema, deviceAddSchema, updateDeviceSchema, type deviceAddInput, type updateDeviceInput } from "@/lib/validations/deviceValidation";
import { and, eq, gt, inArray, lt, ne, or, sql } from "drizzle-orm";
import { formatConsoleName } from "@/lib/utils/tools";
import { DeviceWithStations, getDeviceInputType } from "@/types/deviceTypes";
import { resolveAuthenticatedUser } from "@/lib/utils/helperFunctions";
import { connection } from "next/server";
import { broadCastSeatChange } from "@/lib/utils/realtime";

export const addDevice = async (input: deviceAddInput): Promise<{
    success: boolean;
    message?: string;
    data?: typeof devices.$inferSelect;
}> => {
    const user = await isLoggedIn();
    if (!user) {
        return { success: false, message: "Please Log in first" }
    };
    const { isAdmin } = await checkAccountType();
    if (!isAdmin) {
        return {
            success: false,
            message: "Only admins can add devices"
        }
    };
    const { error, data: parsed } = deviceAddSchema.safeParse(input);
    if (error) {
        return {
            success: false,
            message: error.message
        }
    }

    try {
        const result = await db.transaction(async (tx) => {
            const [insertedDevice] = await tx.insert(devices).values({
                deviceName: parsed.deviceName,
                hourlyRate: String(parsed.hourlyRate),
                maxPlayers: parsed.maxPlayers,
                type: parsed.type,
                extraConsolePrice: parsed.extraConsolePrice !== undefined ? parsed.extraConsolePrice?.toFixed(2) : null,
                supportsFiltering: false
            }).returning();

            const dataForGameStationInsert: Array<typeof gameStations.$inferInsert> = Array.from({ length: parsed.units }, (_, index) => {
                const stationLabel = "#" + String(index + 1);
                return {
                    deviceId: insertedDevice.id,
                    frontendLabel: `Station ${stationLabel}`,
                    stationLabel: `${formatConsoleName(insertedDevice.deviceName)} - Station ${stationLabel}`,
                    isActive: true
                }
            });

            await tx.insert(gameStations).values(dataForGameStationInsert);

            return insertedDevice;
        });

        return {
            success: true,
            data: result
        };
    }
    catch (err) {
        console.error("[addDevice]:", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const updateDevice = async (input: updateDeviceInput): Promise<{
    success: boolean;
    data?: typeof devices.$inferSelect;
    message?: string;
}> => {
    const user = await isLoggedIn();
    if (!user) {
        return {
            success: false,
            message: "Please log in first"
        }
    };
    const { isAdmin } = await checkAccountType();
    if (!isAdmin) {
        return {
            success: false,
            message: "You are not allowed to do this operation"
        }
    };

    const { error, data: parsed } = updateDeviceSchema.safeParse(input);
    if (error) {
        return {
            success: false,
            message: error.message
        }
    }

    try {
        const updated = await db.update(devices).set({
            deviceName: parsed.deviceName,
            type: parsed.type,
            maxPlayers: parsed.maxPlayers,
            hourlyRate: parsed.hourlyRate !== undefined ? String(parsed.hourlyRate) : undefined,
            extraConsolePrice: parsed.extraConsolePrice !== undefined ? String(parsed.extraConsolePrice) : undefined,
        }).where(eq(devices.id, parsed.id)).returning();

        if (!updated) {
            return { success: false, message: "Device not found" };
        };
        return {
            success: true,
            data: updated[0]
        };
    }
    catch (err) {
        console.error("[updateDevice]: ", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const deleteDevice = async (id: string): Promise<{
    success: boolean;
    message?: string;
    deletedDeviceId?: string;
}> => {
    const user = await isLoggedIn();
    if (!user) {
        return {
            success: false,
            message: "Please log in first"
        }
    };
    const { isAdmin } = await checkAccountType();
    if (!isAdmin) {
        return {
            success: false,
            message: "You are not allowed to do this operation"
        }
    };

    try {
        const deleted = await db.delete(devices).where(eq(devices.id, id)).returning({ id: devices.id });
        return {
            success: true,
            deletedDeviceId: deleted[0].id
        };
    }
    catch (err) {
        console.error("[deleteDevice]: ", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const getDeviceTypes = async (): Promise<{
    data?: Array<typeof devices.$inferSelect.type>;
    success: boolean;
    message?: string;
}> => {
    try {
        const deviceTypes = await db.selectDistinct({ type: devices.type }).from(devices);
        const typesAvailable = deviceTypes.map(d => d.type);
        return {
            success: true,
            data: typesAvailable
        }
    }
    catch (err) {
        console.error("[getDeviceTypes]: ", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const getDevices = async (input?: getDeviceInputType): Promise<{
    success: boolean;
    message?: string;
    data?: DeviceWithStations[]
}> => {
    await connection();
    try {
        // const ip = await getClientIp();
        // const rl = await checkRateLimit("general", `getDevices:ip:${ip}`);
        // if (!rl.allowed) {
        //     return {
        //         success: false,
        //         message: `Limit Reached, Retry After - ${rl.retryAfterSeconds}s`
        //     }
        // }
        const now = new Date();
        const starting = input?.startTime ? new Date(input.startTime) : now;
        const ending = input?.endTime ? new Date(input.endTime) : new Date(starting.getTime() + 2 * 60 * 60 * 1000); //Two hours after starttime
        const [gotDevices, bookedRows] = await Promise.all([
            await db.query.devices.findMany({
                with: {
                    game_stations: true
                },
                orderBy: (devices, { asc }) => [asc(devices.deviceName)]
            }),

            await db.select({ stationId: bookingStations.gameStationId }).from(bookingStations)
                .innerJoin(bookings, eq(bookings.id, bookingStations.bookingId))
                .where(
                    and(
                        eq(bookings.isArchived, false),
                        inArray(bookings.bookingStatus, ["hold", "pending", "confirmed"]),
                        or(
                            ne(bookings.bookingStatus, "hold"),
                            gt(bookings.holdExpiresAt, now)
                        ),
                        lt(bookings.startTime, ending),
                        gt(bookings.endTime, starting)
                    )
                )
        ]);

        const bookedStations = new Set(bookedRows.map(row => row.stationId));

        const data: DeviceWithStations[] = gotDevices.map((device) => ({
            ...device,
            game_stations: device.game_stations.map((station) => ({
                ...station,
                isBooked: bookedStations.has(station.id)
            }))
        }))

        return {
            success: true,
            data
        };
    }
    catch (err) {
        console.error("[getDevices]: ", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const addStationToDevice = async (input: addStationToDeviceInput): Promise<{
    success: boolean;
    message?: string;
}> => {
    const { error: zodError, data: zodParsedInput } = addStationToDeviceSchema.safeParse(input);
    if (zodError) {
        return {
            success: false,
            message: "Invalid Input"
        }
    };
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;

    try {
        const isInMaintainance = zodParsedInput.maintainance ? zodParsedInput.maintainance : false;
        let stationLabel: string;
        let frontendLabel: string;
        const [deviceExists] = await db.select({ id: devices.id, deviceName: devices.deviceName }).from(devices).where(eq(devices.id, zodParsedInput.deviceId));
        if (!deviceExists) {
            return {
                success: false,
                message: "Device Doesn't exist"
            }
        }
        if (zodParsedInput.frontendLabel && zodParsedInput.frontendLabel.length > 2) {
            stationLabel = frontendLabel = zodParsedInput.frontendLabel;
        }
        else {
            const existing = await db.select({ gameStationLabel: gameStations.frontendLabel }).from(gameStations).where(eq(gameStations.deviceId, deviceExists.id));
            const usedNumbers = existing.map((row) => {
                const match = row.gameStationLabel.match(/#(\d+)$/);
                return match ? Number(match[1]) : 0;
            }).filter((n) => n > 0);

            const nextNumber = usedNumbers.length > 0 ? Math.max(...usedNumbers) + 1 : 1;
            stationLabel = `#${nextNumber}`;
            frontendLabel = `Station ${stationLabel}`
        };

        await db.insert(gameStations).values({
            deviceId: deviceExists.id,
            stationLabel: `${formatConsoleName(deviceExists.deviceName)} - ${frontendLabel}`,
            isActive: !isInMaintainance,
            frontendLabel: frontendLabel
        });

        return {
            success: true
        }
    }
    catch (err) {
        console.error("[addStationToDevice]: ", err)
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
};

export const deleteStation = async (stationId: string): Promise<{
    success: boolean;
    message?: string;
}> => {
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;
    if (!stationId || stationId.length < 5) {
        return {
            success: false,
            message: "Provide a valid Station id"
        }
    };

    try {
        const [deleteStation] = await db.delete(gameStations).where(eq(gameStations.id, stationId)).returning({ id: gameStations.id });
        if (!deleteStation?.id) {
            return {
                success: false,
                message: "Station Not Found"
            }
        };

        return {
            success: true
        }
    }
    catch (err) {
        console.error("[deleteStation]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
};

export const toggleStationMaintainance = async (stationId: string): Promise<{
    success: boolean;
    message?: string;
    currentlyInMaintainance?: boolean;
}> => {
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;

    try {
        const [updatedStation] = await db.update(gameStations).set({ isActive: sql`NOT ${gameStations.isActive}` }).where(eq(gameStations.id, stationId)).returning({ id: gameStations.id, isCurrentlyActive: gameStations.isActive });
        if (!updatedStation?.id) {
            return {
                success: false,
                message: "Station Not Found"
            }
        };
        await broadCastSeatChange({
            action: "maintenance",
            stationIds: [updatedStation.id]
        });
        return {
            success: true,
            currentlyInMaintainance: !updatedStation.isCurrentlyActive
        };
    }
    catch (err) {
        console.error("[toggleStationMaintainance]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}