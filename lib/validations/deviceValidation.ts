import { deviceTypeEnum } from "@/src/db/schema";
import z from "zod";

export const deviceAddSchema = z.object({
    deviceName: z.string(),
    units: z.number().nonnegative(),
    type: z.enum(deviceTypeEnum.enumValues),
    maxPlayers: z.number().nonnegative().min(1, "Minimum 1 player needed"),
    hourlyRate: z.number().nonnegative(),
    extraConsolePrice: z.number().nonnegative().optional()
});

export const updateDeviceSchema = z.object({
    id: z.string(),
    deviceName: z.string().optional(),
    units: z.number().nonnegative().optional(),
    type: z.enum(deviceTypeEnum.enumValues).optional(),
    maxPlayers: z.number().nonnegative().min(1, "Minimum 1 player needed").optional(),
    hourlyRate: z.number().nonnegative().optional(),
    extraConsolePrice: z.number().nonnegative().optional()
});

export const addStationToDeviceSchema = z.object({
    deviceId: z.uuid(),
    frontendLabel: z.string().max(11).optional(),
    maintainance: z.boolean().optional()
});

export type deviceAddInput = z.infer<typeof deviceAddSchema>;
export type updateDeviceInput = z.infer<typeof updateDeviceSchema>;
export type addStationToDeviceInput = z.infer<typeof addStationToDeviceSchema>;