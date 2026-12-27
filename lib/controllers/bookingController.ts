"use server";
import { db } from "@/src/index";
import { bookingItems, bookings, bookingStations, bookingStatusEnum, devices, foodItems, gameStations, profiles, redeemCode } from "@/src/db/schema";
import { eq, and, gte, lt, asc, desc, inArray, gt, ne, or, sql, lte, notInArray, count } from "drizzle-orm";
import { getClientIp, resolveAuthenticatedUser } from "@/lib/utils/helperFunctions";
import { BookSeatInput, bookSeatSchema, getBookingDetailsInput, getBookingDetailsSchema, offlineBookingInput, offlineBookingSchema, SeatHoldeInput, seatHoldSchema, verifyPaymentSchema, VerifySignatureInput } from "@/lib/validations/bookingValidation";
import { razorpay } from "@/lib/setup-files/razorpay.config";
import { validatePaymentVerification } from "razorpay/dist/utils/razorpay-utils";
import { calculateDuration, formatToNormalDate, formatToNormalTime, rupeesToPaise } from "@/lib/utils/tools";
import { BookingDetailsResponse, DeviceType, getBookingHistoryAdminData } from "@/types/bookingTypes";
import { addPoints } from "@/lib/actions/rewardActions";
import { resendClient } from "@/lib/setup-files/resend-client";
import z from "zod";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { connection } from "next/server";
import { UserDashboardBookingItem } from "@/types/dashboardTypes";
import { broadCastSeatChange } from "@/lib/utils/realtime";

//Main functions
export const getCurrentBookings = async (): Promise<{
    success: boolean;
    message?: string;
    data?: Array<typeof bookings.$inferSelect>;
}> => {
    const { dbuser, error } = await resolveAuthenticatedUser("user");
    if (error) return error;

    const now = new Date();

    try {
        const gotBookings = await db.select().from(bookings).where(and(
            eq(bookings.userId, dbuser.userId),
            eq(bookings.isArchived, false),
            gte(bookings.endTime, now)
        )).orderBy(asc(bookings.startTime));

        return {
            success: true,
            data: gotBookings
        }
    }
    catch (err) {
        console.error("[getCurrentBookings]: ", err)
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const getActiveBooking = async (): Promise<{
    success: boolean;
    message?: string;
    data?: {
        bookingId: string;
        holdExpiresAt: string | Date;
        startTime: Date;
        endTime: Date;
        status: string;
    } | null
}> => {
    //Authentication
    const { dbuser, error: authError } = await resolveAuthenticatedUser("user");
    if (authError) return { success: false, data: null };

    try {

        const now = new Date();
        const [activeBooking] = await db.select({
            bookingId: bookings.id,
            holdExpiresAt: bookings.holdExpiresAt,
            startTime: bookings.startTime,
            endTime: bookings.endTime,
            status: bookings.bookingStatus
        })
            .from(bookings)
            .where(and(
                eq(bookings.userId, dbuser.userId),
                inArray(bookings.bookingStatus, ["pending", "hold"]),
                eq(bookings.isArchived, false),
                gte(bookings.holdExpiresAt, now)
            ))
            .limit(1);

        if (!activeBooking) {
            return {
                success: true,
                data: null
            }
        }

        return {
            success: true,
            data: {
                bookingId: activeBooking.bookingId,
                holdExpiresAt: activeBooking.holdExpiresAt!,
                status: activeBooking.status,
                startTime: activeBooking.startTime,
                endTime: activeBooking.endTime
            }
        }
    }
    catch (err) {
        console.error("[getActiveBooking]: ", err);
        return {
            success: false,
            message: "Something Went Wrong",
            data: null
        }
    }
};

export const getFreeSeatsCount = async (): Promise<{
    success: boolean;
    message?: string;
    freeSeatsCount?: number | string;
}> => {
    await connection();
    try {
        const now = new Date();
        const [counts] = await db.select({
            totalStations: sql<number>`count(distinct ${gameStations.id})::int`,
            bookedStations: sql<number>`count(distinct ${gameStations.id}) filter(where ${bookings.id} is not null)::int`
        }).from(gameStations)
            .leftJoin(bookingStations, and(
                eq(bookingStations.gameStationId, gameStations.id),
                gt(bookingStations.endTime, now),
                lte(bookingStations.startTime, now)
            ))
            .leftJoin(bookings, and(
                eq(bookings.id, bookingStations.bookingId),
                eq(bookings.isArchived, false),
                notInArray(bookings.bookingStatus, ["cancelled", "completed"]),
                or(
                    ne(bookings.bookingStatus, "hold"),
                    gt(bookings.holdExpiresAt, now)
                )
            ))
            .where(eq(gameStations.isActive, true));

        const freeStations = Math.max(0, (counts?.totalStations ?? 0) - (counts?.bookedStations ?? 0));

        return {
            success: true,
            freeSeatsCount: freeStations
        }
    }
    catch (err) {
        console.error("[getFreeSeatsCount]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}

export const getBookingDetails = async (input: getBookingDetailsInput): Promise<BookingDetailsResponse> => {
    const { error: zoderror, data: parsedId } = getBookingDetailsSchema.safeParse(input);
    if (zoderror) return { success: false, message: zoderror.message };

    const { dbuser, error: authError } = await resolveAuthenticatedUser("user");
    if (authError) return authError;

    try {

        const result = await db.select({
            id: bookings.id,
            status: bookings.bookingStatus,
            startTime: bookings.startTime,
            endTime: bookings.endTime,
            totalAmount: bookings.totalAmount,
            discountAmount: bookings.discountAmount,
            playersCount: bookings.playersCount,
            holdExpiresAt: bookings.holdExpiresAt,
            razorpayOrderId: bookings.razorpayOrderId,
            paidAmount: bookings.paidAmount,

            // Device info
            deviceName: devices.deviceName,
            hourlyRate: devices.hourlyRate,

            // Snack info (from leftJoin)
            foodName: foodItems.name,
            foodQty: bookingItems.qty,
            foodPrice: bookingItems.unitPrice,
        })
            .from(bookings)
            .innerJoin(bookingStations, eq(bookingStations.bookingId, bookings.id))
            .innerJoin(gameStations, eq(bookingStations.gameStationId, gameStations.id))
            .innerJoin(devices, eq(gameStations.deviceId, devices.id))
            .leftJoin(bookingItems, eq(bookings.id, bookingItems.bookingId))
            .leftJoin(foodItems, eq(bookingItems.foodItemId, foodItems.id))
            .where(and(
                eq(bookings.id, parsedId.bookingId),
                eq(bookings.userId, dbuser.userId)
            ));

        if (result.length === 0) {
            return { success: false, message: "Booking not found" };
        }
        const baseRow = result[0];
        const foodMap = new Map<string, { name: string; unitPrice: string; qty: number }>();
        for (const r of result) {
            if (r.foodName && !foodMap.has(r.foodName)) {
                foodMap.set(r.foodName, {
                    name: r.foodName,
                    qty: r.foodQty!,
                    unitPrice: r.foodPrice!
                })
            }
        }
        const foodItemsArray = Array.from(foodMap.values());
        const amountAfterDiscount = Math.max(0, Number(baseRow.totalAmount) - Number(baseRow.discountAmount || 0)).toFixed(2);
        return {
            success: true,
            data: {
                id: baseRow.id,
                status: baseRow.status,
                holdExpiresAt: baseRow.holdExpiresAt,
                totalAmount: baseRow.totalAmount,
                paidAmount: baseRow.paidAmount ?? amountAfterDiscount,
                endTime: baseRow.endTime,
                startTime: baseRow.startTime,
                hourlyRate: baseRow.hourlyRate,
                playersCount: baseRow.playersCount,
                razorpayOrderId: baseRow.razorpayOrderId,

                deviceName: baseRow.deviceName,

                foodItems: foodItemsArray
            }
        }
    }
    catch (err) {
        console.error("[getBookingDetails]: ", err);
        return {
            success: false,
            message: "Something Went Wrong, Try again"
        }
    }
};

export const getBookingHistory = async (): Promise<{
    success: boolean;
    message?: string;
    data?: Array<typeof bookings.$inferSelect>
}> => {
    const { dbuser, error } = await resolveAuthenticatedUser("user");
    if (error) return error;

    const now = new Date();

    try {
        const pastBookings = await db.select().from(bookings).where(and(
            eq(bookings.userId, dbuser.userId),
            eq(bookings.isArchived, false),
            lt(bookings.endTime, now)
        )).orderBy(desc(bookings.startTime));

        return {
            success: true,
            data: pastBookings
        }
    }
    catch (err) {
        console.error("[getBookingHistory]: ", err)
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const holdSeat = async (input: SeatHoldeInput): Promise<{
    success: boolean;
    message?: string;
    data?: typeof bookings.$inferSelect
}> => {
    //Verify authentication
    const { dbuser, error } = await resolveAuthenticatedUser("user");
    if (error) return error;
    const rl = await checkRateLimit("booking", `holdSeat:user:${dbuser.userId}`);
    if (!rl.allowed) {
        return {
            success: false,
            message: `Limit Reached, Try again after ${rl.retryAfterSeconds}s`
        }
    };
    //Parsing
    const { error: zoderror, data: parsed } = seatHoldSchema.safeParse(input);
    if (zoderror) { return { success: false, message: zoderror.message } };
    if (parsed.gameStations.length === 0) {
        return {
            success: false,
            message: "Choose Atleast one station to play"
        }
    }

    try {
        //Input Checks
        const now = new Date();
        const convertedStartTime = new Date(parsed.startTime);
        const convertedEndTime = new Date(parsed.endTime);
        const durationInHours = (convertedEndTime.getTime() - convertedStartTime.getTime()) / (1000 * 60 * 60);

        if (convertedStartTime >= convertedEndTime) {
            return {
                success: false,
                message: "Endtime must be after StartTime"
            }
        };
        if (convertedStartTime < now) {
            return {
                success: false,
                message: "StartTime must be in future"
            }
        };
        if (durationInHours < 0.5) {
            return {
                success: false,
                message: "Minimum duration must be 30 minutes"
            }
        };
        const requestedStationIds = parsed.gameStations.map((s) => s.stationId);
        const dbRecords = requestedStationIds.length > 0 ?
            await db.select({
                stationId: gameStations.id,
                stationLabel: gameStations.stationLabel,
                frontendLabel: gameStations.frontendLabel,
                isActive: gameStations.isActive,

                //Device Details
                deviceId: devices.id,
                deviceName: devices.deviceName,
                maxPlayers: devices.maxPlayers,
                extraConsolePrice: devices.extraConsolePrice,
                deviceHourlyRate: devices.hourlyRate,

                conflictBookingId: bookings.id,
            })
                .from(gameStations)
                .innerJoin(devices, eq(gameStations.deviceId, devices.id))
                .leftJoin(bookingStations, and(
                    eq(bookingStations.gameStationId, gameStations.id),
                    lt(bookingStations.startTime, convertedEndTime),
                    gt(bookingStations.endTime, convertedStartTime)
                ))
                .leftJoin(bookings, and(
                    eq(bookings.id, bookingStations.bookingId),
                    eq(bookings.isArchived, false),
                    inArray(bookings.bookingStatus, ["hold", "confirmed", "pending"]),
                    or(
                        ne(bookings.bookingStatus, "hold"),
                        gt(bookings.holdExpiresAt, now)
                    )
                ))
                .where(inArray(gameStations.id, requestedStationIds))
            : [];

        if (dbRecords.length === 0 || new Set(dbRecords.map(s => s.stationId)).size !== requestedStationIds.length) {
            return {
                success: false,
                message: "One or more selected Stations do not exist"
            }
        };
        const hasInactiveStations = dbRecords.some((s) => !s.isActive);
        const inactiveStations = dbRecords.filter((s) => !s.isActive);
        if (hasInactiveStations) {
            return {
                success: false,
                message: `Stations Under Maintenance: ${inactiveStations.map((s) => s.frontendLabel).join(", ")}`
            }
        };

        const conflict = dbRecords.find(s => s.conflictBookingId !== null);
        if (conflict) {
            return {
                success: false,
                message: `Station ${conflict.frontendLabel} is already reserved for this time.`
            }
        };

        const stationsMapped = new Map(dbRecords.map((s) => [s.stationId, s]));
        let totalPlayers = 0;
        let totalCalculatedAmount = 0;

        for (const item of parsed.gameStations) {
            //First get the station by id
            const singleStation = stationsMapped.get(item.stationId)!;

            //playerscount check 
            if (item.playersCount <= 0 || item.playersCount > singleStation.maxPlayers) {
                return {
                    success: false,
                    message: `Station ${singleStation.frontendLabel} allows 1 to ${singleStation.maxPlayers} players.`
                };
            };

            //totalplayers add
            totalPlayers += item.playersCount;
            //totalamount calculate
            totalCalculatedAmount += durationInHours * Number(singleStation.deviceHourlyRate) * item.playersCount;
        };

        const holdExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

        const insertHoldTx = () =>
            db.transaction(async (tx) => {
                const [insertedData] = await tx
                    .insert(bookings)
                    .values({
                        userId: dbuser.userId,
                        endTime: convertedEndTime,
                        startTime: convertedStartTime,
                        totalAmount: totalCalculatedAmount.toFixed(2),
                        bookingStatus: "hold",
                        holdExpiresAt,
                        playersCount: totalPlayers,
                    })
                    .returning();

                const stationRows: Array<typeof bookingStations.$inferInsert> =
                    parsed.gameStations.map((station) => ({
                        bookingId: insertedData.id,
                        gameStationId: station.stationId,
                        startTime: convertedStartTime,
                        endTime: convertedEndTime,
                        playersCount: station.playersCount,
                    }));
                await tx.insert(bookingStations).values(stationRows);

                return insertedData;
            });

        let newBooking;
        try {
            // Fast path: 0 extra DB calls
            newBooking = await insertHoldTx();
        } catch (txErr: unknown) {
            const errObj = txErr as { code?: string; cause?: { code?: string } };
            if ((errObj?.code ?? errObj?.cause?.code) !== "23P01") {
                throw txErr;
            }

            // Slow path (only on 23P01): clear overlapping expired holds, then retry once
            const retryNow = new Date();
            const expiredHoldRows = await db
                .select({ bookingId: bookings.id })
                .from(bookings)
                .innerJoin(bookingStations, eq(bookingStations.bookingId, bookings.id))
                .where(
                    and(
                        eq(bookings.bookingStatus, "hold"),
                        lte(bookings.holdExpiresAt, retryNow),
                        inArray(bookingStations.gameStationId, requestedStationIds),
                        lt(bookingStations.startTime, convertedEndTime),
                        gt(bookingStations.endTime, convertedStartTime)
                    )
                );

            const expiredIds = [...new Set(expiredHoldRows.map((r) => r.bookingId))];
            if (expiredIds.length === 0) {
                throw txErr; // Real active-booking collision -> outer catch returns 23P01 message
            }

            // Re-check status/expiry on DELETE so we never delete a hold that just turned pending/confirmed
            const deleted = await db
                .delete(bookings)
                .where(
                    and(
                        inArray(bookings.id, expiredIds),
                        eq(bookings.bookingStatus, "hold"),
                        lte(bookings.holdExpiresAt, retryNow)
                    )
                )
                .returning({ id: bookings.id });

            if (deleted.length === 0) {
                throw txErr;
            }

            // Retry once; if another user wins the race, outer catch handles the second 23P01
            newBooking = await insertHoldTx();
        };

        await broadCastSeatChange({
            action: "hold",
            bookingId: newBooking.id,
            stationIds: requestedStationIds,
            endTime: convertedEndTime.toISOString(),
            startTime: convertedStartTime.toISOString(),
            holdExpiresAt: holdExpiresAt.toISOString()
        });

        return {
            success: true,
            data: newBooking,
            message: `Seat held for 5 minutes`
        };
    }
    catch (err: any) {
        if (err?.message === "NO_STATIONS_AVAILABLE") {
            return {
                success: false,
                message: "All setups for this device are currently booked for the selected time slot."
            };
        }

        const code = err?.code ?? err?.cause?.code;
        if (code === "23P01") {
            return {
                success: false,
                message: "This station was just claimed by someone else. Please try again.",
            };
        }

        console.error("[holdSeat]: ", err);
        return {
            success: false,
            message: "Something went wrong while holding the seat."
        };
    }
};

export const bookSeat = async (input: BookSeatInput): Promise<{
    success: boolean;
    message?: string;
    data?: {
        razorpay_orderId: string;
        updatedBooking: typeof bookings.$inferSelect;
        payableAmount: number;
    }
}> => {
    //Checking user
    const { error: usererror, dbuser } = await resolveAuthenticatedUser("user");
    if (usererror) return usererror;
    //Checking Input
    const { data: parsedinput, error: zodError } = bookSeatSchema.safeParse(input);
    if (zodError) return { success: false, message: zodError.message };
    const ip = await getClientIp();
    const rl = await checkRateLimit("booking", `bookSeat:userId:${dbuser.userId}:ip:${ip}`);
    if (!rl.allowed) {
        return {
            success: false,
            message: `Limit Reached, Try again After ${rl.retryAfterSeconds}s`
        }
    };

    try {
        //Check if seat held and belongs to current user
        const [booking] = await db.select().from(bookings).where(and(
            eq(bookings.id, parsedinput.bookingId),
            eq(bookings.userId, dbuser.userId)
        ));

        if (!booking) {
            return {
                success: false,
                message: "Booking not found"
            }
        };

        //Checking times
        const now = new Date();
        const expiretime = booking.holdExpiresAt ? new Date(booking.holdExpiresAt) : null;
        //Checking if hold time is ended
        if (!expiretime || expiretime < now) {
            return {
                success: false,
                message: "Booking expired or not held by you"
            }
        };
        //Checking if user left after creating new booking and comes back to retry -- Idempotent function
        if (booking.bookingStatus === "pending" && booking.razorpayOrderId) {
            const payableAmount = Math.max(0, Number(booking.totalAmount) - Number(booking.discountAmount || 0)).toFixed(2);
            return {
                success: true,
                data: {
                    razorpay_orderId: booking.razorpayOrderId,
                    updatedBooking: booking,
                    payableAmount: Number(payableAmount)
                }
            }
        };
        //Checking if user has failed payment/booking
        if (booking.bookingStatus === "cancelled") {
            return {
                success: false,
                message: "This booking has been cancelled, Please Start New Booking"
            }
        };
        //Returning if this booking is already confirmed -- Race Condition
        if (booking.bookingStatus === "confirmed") {
            return {
                success: false,
                message: "This booking is ALREADY PAID and CONFIRMED"
            }
        }
        //Checking if user has holded seat before creating a new booking
        if (booking.bookingStatus !== "hold") {
            return {
                success: false,
                message: "Booking Expired"
            }
        }
        //Extracting foodItemId from frontend - used Set to avoid duplicate ids
        const foodItemIds = [...new Set(parsedinput.foodItems.map((f) => f.foodItemId))];
        //Getting details of foodItem from database containing same Ids
        const foodItemsforBooking = foodItemIds.length > 0
            ? await db.select().from(foodItems).where(inArray(foodItems.id, foodItemIds))
            : [];
        //Checking if item is out of stock
        const outOfStock = foodItemsforBooking.filter(item => !item.isAvailable);
        if (outOfStock.length > 0) {
            return {
                success: false,
                message: `Items out of stock: ${outOfStock.map(i => i.name).join(", ")}`
            };
        };
        //Filtering which foodItems Details are found in database
        const foundIds = new Set(
            foodItemsforBooking.map((item) => item.id)
        );
        //Counting Missing Ids from database
        const missingIds = foodItemIds.filter(
            (id) => !foundIds.has(id)
        );
        if (missingIds.length > 0) {
            return {
                success: false,
                message: `Food items not found: ${missingIds.join(", ")}`
            }
        };
        //Converting each foodItem in object that database required before inserting all togather
        const foodsMapped = new Map(foodItemsforBooking.map((f) => [f.id, f]));
        const foodsForJunctionTable = parsedinput.foodItems.map((item) => {
            const singleItem = foodsMapped.get(item.foodItemId);

            return {
                bookingId: booking.id,
                foodItemId: item.foodItemId,
                unitPrice: singleItem?.price!,
                qty: item.qty,
            }
        });
        let discount = 0;
        let codeId: string | null = null;
        let codeToDeduct: typeof redeemCode.$inferSelect | null = null;

        if (parsedinput.redeemCode) {
            const [foundcode] = await db.select().from(redeemCode).where(and(
                eq(redeemCode.code, parsedinput.redeemCode),
                eq(redeemCode.codeStatus, "active"),
                gt(redeemCode.validTill, now)
            ));

            if (foundcode && foundcode.balance > 0) {
                const deviceCost = Number(booking.totalAmount);
                discount = Math.min(deviceCost, foundcode.balance);
                codeId = foundcode.id;
                codeToDeduct = foundcode;
            }
        }
        //Calculating total amount
        const totalFoodAmount = parsedinput.foodItems.reduce((sum, item) => {
            const singleItem = foodsMapped.get(item.foodItemId);
            return sum + Number(singleItem?.price) * item.qty
        }, 0);
        //The amount to send in frontend for review screen
        const deviceCostAfterDiscount = Math.max(0, (Number(booking.totalAmount) - discount));
        const finalBookingAmount = (deviceCostAfterDiscount + totalFoodAmount).toFixed(2);
        const originalBookingAmount = (Number(booking.totalAmount) + totalFoodAmount).toFixed(2)
        const isFreebooking = Number(finalBookingAmount) === 0;
        if (isFreebooking) {
            const result = await db.transaction(async (tx) => {
                if (foodsForJunctionTable.length > 0) {
                    await tx.insert(bookingItems).values(foodsForJunctionTable);
                };

                if (codeId && codeToDeduct) {
                    const remainingBalance = codeToDeduct.balance - discount;
                    await tx.update(redeemCode).set({
                        balance: remainingBalance,
                        codeStatus: remainingBalance === 0 ? "used" : "active"
                    }).where(eq(redeemCode.id, codeId));
                };

                const [updatedBooking] = await tx.update(bookings).set({
                    bookingStatus: "confirmed",
                    totalAmount: originalBookingAmount,
                    paidAmount: "0.00",
                    redeemCodeId: codeId,
                    discountAmount: discount.toFixed(2),
                    paymentMethod: "coupon_code"
                }).where(eq(bookings.id, booking.id)).returning();
                return { updatedBooking };
            });

            await broadCastSeatChange({
                action: "confirmed",
                bookingId: result.updatedBooking.id,
                startTime: result.updatedBooking.startTime.toISOString(),
                endTime: result.updatedBooking.endTime.toISOString()
            });

            return {
                success: true,
                data: {
                    razorpay_orderId: "", // Empty string signals no Razorpay popup needed
                    updatedBooking: result.updatedBooking,
                    payableAmount: 0
                }
            };
        }
        //Converted that amount in paise because razorpay takes it in paise
        const totalAmountInPaise = rupeesToPaise(finalBookingAmount);
        //Creating Razropay order
        const razorOrder = await razorpay.orders.create({
            amount: totalAmountInPaise,
            currency: "INR",
            receipt: booking.id,
            notes: {
                bookingId: booking.id,
                redeemCodeId: codeId ?? ""
            }
        });
        //Transection for foodItems insertion and updating booking
        const newBooking = await db.transaction(async (tx) => {
            if (foodsForJunctionTable.length > 0) {
                await tx.insert(bookingItems).values(foodsForJunctionTable)
            };

            const [updatedBooking] = await tx.update(bookings).set({
                bookingStatus: "pending",
                totalAmount: originalBookingAmount,
                discountAmount: discount.toFixed(2),
                redeemCodeId: codeId,
                paymentMethod: "razorpay",
                razorpayOrderId: razorOrder.id
            }).where(eq(bookings.id, booking.id)).returning();

            return {
                success: true,
                updatedBooking,
                razorpay_order_id: razorOrder.id
            }
        });

        if (!newBooking.success) {
            return {
                success: false,
                message: "Booking Failed"
            }
        };

        return {
            success: true,
            data: {
                razorpay_orderId: newBooking.razorpay_order_id!,
                updatedBooking: newBooking.updatedBooking!,
                payableAmount: Number(finalBookingAmount)
            }
        }
    }
    catch (err) {
        console.error("[bookSeat]: ", err);
        return {
            success: false,
            message: "Something Went Wrong while booking"
        }
    }
};

export const cancelBooking = async (inputBookingId: string): Promise<{
    success: boolean;
    message?: string;
}> => {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("user");
    if (authError) return authError;
    const rl = await checkRateLimit("booking", `cancelBooking:userId:${dbuser.userId}`);
    if (!rl.allowed) {
        return {
            success: false,
            message: `Limit Reached, Try again After ${rl.retryAfterSeconds}s`
        }
    };
    if (!inputBookingId) return { success: false, message: "Please Provide booking Id" };
    const parsedbookingId = z.uuid().safeParse(inputBookingId);
    if (!parsedbookingId.success) {
        return {
            success: false,
            message: "Please Provide valid bookingid"
        }
    };

    try {

        const bookingId = parsedbookingId.data;
        const [bookingFound] = await db.select().from(bookings).where(and(
            eq(bookings.userId, dbuser.userId),
            eq(bookings.id, bookingId),
            eq(bookings.isArchived, false)
        ));

        if (!bookingFound) {
            return {
                success: false,
                message: "Booking Not Found"
            }
        };

        if (bookingFound.bookingStatus === "completed" || bookingFound.bookingStatus === "cancelled") {
            return {
                success: false,
                message: `Your Booking is Already ${bookingFound.bookingStatus}`
            }
        };
        const now = new Date();
        if (bookingFound.startTime <= now) {
            return {
                success: false,
                message: "You Can't Cancel Current bookings"
            }
        }

        if (bookingFound.bookingStatus === "confirmed") {
            const deletedStationTransaction = await db.transaction(async (tx) => {
                await tx.update(bookings).set({
                    bookingStatus: "cancelled",
                    cancelledAt: now,
                    holdExpiresAt: now,
                    rewardGranted: false
                }).where(and(
                    eq(bookings.userId, dbuser.userId),
                    eq(bookings.id, bookingFound.id)
                ));

                if (bookingFound.rewardGranted) {
                    await tx.update(profiles).set({
                        rewardPoints: sql`GREATEST(0, ${profiles.rewardPoints} - 10)`
                    }).where(eq(profiles.id, dbuser.userId));
                };

                const deletedStationIds = await tx.delete(bookingStations).where(and(
                    eq(bookingStations.bookingId, bookingFound.id)
                )).returning({ id: bookingStations.gameStationId });
                return deletedStationIds;
            });

            await broadCastSeatChange({
                action: "cancelled",
                stationIds: deletedStationTransaction.map(ds => ds.id),
                startTime: bookingFound.startTime.toISOString(),
                endTime: bookingFound.endTime.toISOString(),
            });
        }
        else {
            const transaction = await db.transaction(async (tx) => {
                await tx.update(bookings).set({
                    bookingStatus: "cancelled",
                    cancelledAt: now,
                    holdExpiresAt: now,
                    rewardGranted: false
                }).where(and(
                    eq(bookings.id, bookingFound.id),
                    eq(bookings.userId, dbuser.userId),
                    inArray(bookings.bookingStatus, ["hold", "pending"])
                ));

                const deletedStationIds = await tx.delete(bookingStations).where(eq(bookingStations.bookingId, bookingFound.id)).returning({ id: bookingStations.gameStationId });
                return deletedStationIds;
            });
            await broadCastSeatChange({
                action: "cancelled",
                stationIds: transaction.map(ds => ds.id),
                startTime: bookingFound.startTime.toISOString(),
                endTime: bookingFound.endTime.toISOString(),
            })
        };

        await resendClient.emails.send({
            to: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "websitet547@gmail.com",
            subject: "Booking Cancelled - Refund",
            text: `
            Booking ${bookingFound.id} Cancelled by user here are the details: 
            
            ${bookingFound}
            `,
            from: process.env.FROM_EMAIL ?? "narendradubey43328@gmail.com"
        });

        return {
            success: true,
            message: "Booking Cancelled"
        }
    }
    catch (err) {
        console.error("[cancelBooking]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}

export const verifyPayment = async (input: VerifySignatureInput): Promise<{
    success: boolean;
    message?: string;
    data?: {
        bookingId: string;
        date: string;
        startTime: string;
        endTime: string;
        players: string | number;
        deviceName: string;
        deviceType: string | typeof devices.type;
        paidAmount: string | number;
        currentPoints: string | number;
        rewardMessage?: string;
    }
}> => {
    const { error: zoderror, data: parsedInput } = verifyPaymentSchema.safeParse(input);
    if (zoderror) return { success: false, message: zoderror.message };

    //Authentication check
    const { error: authError, dbuser } = await resolveAuthenticatedUser("user");
    if (authError) return authError;
    const rl = await checkRateLimit("paymentVerify", `verifyPayment:userId:${dbuser.userId}`);
    if (!rl.allowed) {
        return {
            success: false,
            message: `Limit Reached, Try again after ${rl.retryAfterSeconds}s`
        }
    };

    try {

        //OwnerShip Check
        const [bookingresponse] = await db.select({
            booking: bookings,
            device: {
                name: devices.deviceName,
                type: devices.type
            },
            userPoints: profiles.rewardPoints
        })
            .from(bookings)
            .where(and(
                eq(bookings.id, parsedInput.bookingId),
                eq(bookings.userId, dbuser.userId)
            ))
            .innerJoin(bookingStations, eq(bookingStations.bookingId, bookings.id))
            .innerJoin(gameStations, eq(bookingStations.gameStationId, gameStations.id))
            .innerJoin(devices, eq(gameStations.deviceId, devices.id))
            .innerJoin(profiles, eq(bookings.userId, profiles.id));

        if (!bookingresponse) {
            return {
                success: false,
                message: "Booking Not Found"
            }
        };
        if (bookingresponse.booking.bookingStatus === "confirmed") {
            return {
                success: true,
                message: "Booking Already CONFIRMED",
                data: {
                    bookingId: bookingresponse.booking.id,
                    deviceName: bookingresponse.device.name,
                    deviceType: bookingresponse.device.type,
                    players: bookingresponse.booking.playersCount,
                    paidAmount: bookingresponse.booking.paidAmount!,
                    date: formatToNormalDate(bookingresponse.booking.startTime),
                    startTime: formatToNormalTime(bookingresponse.booking.startTime),
                    endTime: formatToNormalTime(bookingresponse.booking.endTime),
                    currentPoints: bookingresponse.userPoints
                }
            }
        };
        if (bookingresponse.booking.bookingStatus !== "pending") {
            return {
                success: false,
                message: `Invalid bookingStatus - ${bookingresponse.booking.bookingStatus}`
            }
        };
        const storedOrderId = bookingresponse.booking.razorpayOrderId;

        if (!storedOrderId || storedOrderId !== parsedInput.razorpay_order_id) {
            return {
                success: false,
                message: "Payment order does not match this booking"
            };
        }

        const isPaymentSuccessfull = validatePaymentVerification({
            order_id: bookingresponse.booking.razorpayOrderId!,
            payment_id: parsedInput.razorpay_payment_id
        }, parsedInput.razorpay_signature, process.env.RAZORPAY_SECRET!);

        if (!isPaymentSuccessfull) {
            return {
                success: false,
                message: "Payment Failed"
            }
        };

        const payableAmount = Math.max(0, Number(bookingresponse.booking.totalAmount) - Number(bookingresponse.booking.discountAmount || 0)).toFixed(2);
        const updatedBooking = await db.transaction(async (tx) => {
            const [confirmed] = await tx.update(bookings).set({
                bookingStatus: "confirmed",
                paidAmount: payableAmount,
                razorpayPaymentId: parsedInput.razorpay_payment_id
            }).where(and(
                eq(bookings.id, bookingresponse.booking.id),
                eq(bookings.userId, dbuser.userId)
            )).returning();

            if (bookingresponse.booking.redeemCodeId) {
                const discount = Number(bookingresponse.booking.discountAmount || 0);
                if (discount > 0) {
                    await tx.update(redeemCode).set({
                        // Dynamic: subtracts exact discount (e.g., 59, leaving 31!)
                        balance: sql`GREATEST(0, ${redeemCode.balance} - ${discount})`,
                        codeStatus: sql`CASE WHEN ${redeemCode.balance} <= ${discount} THEN 'used'::code_status_enum ELSE 'active'::code_status_enum END`
                    }).where(eq(redeemCode.id, bookingresponse.booking.redeemCodeId));
                }
            }

            return confirmed;
        });

        await broadCastSeatChange({
            action: "confirmed",
            bookingId: updatedBooking.id,
            endTime: updatedBooking.endTime.toISOString(),
            startTime: updatedBooking.startTime.toISOString()
        })

        const { currentPoints, success: addpointSuccess, message: addpointMessage } = await addPoints(dbuser.userId, updatedBooking.id);
        const pointsToSendInResponse = addpointSuccess ? currentPoints : bookingresponse.userPoints;
        return {
            success: true,
            data: {
                bookingId: updatedBooking.id,
                paidAmount: updatedBooking.paidAmount!,
                deviceName: bookingresponse.device.name,
                deviceType: bookingresponse.device.type,
                date: formatToNormalDate(updatedBooking.startTime),
                startTime: formatToNormalTime(updatedBooking.startTime),
                endTime: formatToNormalTime(updatedBooking.endTime),
                players: updatedBooking.playersCount,
                currentPoints: pointsToSendInResponse!,
                rewardMessage: addpointSuccess ? undefined : addpointMessage
            }
        }
    }
    catch (err) {
        console.error("[verifyPayment]: ", err);
        return {
            success: false,
            message: "Something Went Wrong while verifying payment"
        }
    }
};

export const checkBooking = async (bookingId: string): Promise<{
    success: boolean;
    message?: string;
    isValid?: boolean;
}> => {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("admin");
    if (authError) return { success: false, message: authError.message, isValid: false };
    const ip = await getClientIp();
    const rl = await checkRateLimit("general", `checkBooking:admin:${dbuser.userId}:ip:${ip}`);
    if (!rl.allowed) {
        return {
            success: false,
            message: `Limit Reached,Try again after ${rl.retryAfterSeconds}s`
        }
    };

    if (bookingId.length <= 5) {
        return {
            success: false,
            message: "Please put valid booking Id",
            isValid: false
        }
    };

    try {

        const [bookingFound] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
        if (!bookingFound) {
            return {
                success: false,
                message: "Booking Not Found",
                isValid: false
            }
        };

        const now = new Date();
        if (bookingFound.endTime < now) {
            return {
                success: false,
                isValid: false,
                message: "Booking Expired"
            }
        };

        if (bookingFound.bookingStatus !== "confirmed") {
            const pendingAmount = Math.max(0, Number(bookingFound.totalAmount) - Number(bookingFound.discountAmount || 0)).toFixed(2);
            return {
                success: false,
                isValid: false,
                message: `Payment Pending of ${pendingAmount}`
            }
        };

        return {
            success: true,
            isValid: true
        }
    }
    catch (err) {
        console.error("[checkBooking]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
};

export const deleteBooking = async (bookingId: string): Promise<{
    success: boolean;
    message?: string;
}> => {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("user");
    if (authError) return authError;

    try {

        const [findBooking] = await db.select().from(bookings).where(and(
            eq(bookings.id, bookingId),
            eq(bookings.userId, dbuser.userId)
        ));

        if (!findBooking) {
            return {
                success: false,
                message: "Booking Not Found"
            }
        };
        if (findBooking.isArchived) {
            return {
                success: false,
                message: "Booking Already Deleted"
            }
        };

        await db.update(bookings).set({ isArchived: true }).where(and(
            eq(bookings.id, findBooking.id),
            eq(bookings.userId, dbuser.userId)
        ));

        return {
            success: true
        };
    }
    catch (err) {
        console.error("[deleteBooking]: ", err);
        return {
            success: false,
            message: "Something went Wrong"
        }
    }
};

export const getActiveSession = async (): Promise<{ success: boolean; message?: string; data?: UserDashboardBookingItem; totalHoursPlayed?: number }> => {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("user");
    if (authError) return authError;
    try {
        const now = new Date();
        const [fetchedData] = await db.select({
            id: bookings.id,
            startTime: bookings.startTime,
            endTime: bookings.endTime,
            playersCount: bookings.playersCount,
            bookingStatus: bookings.bookingStatus,
            bookedStations: sql<string[] | null>`
            array_agg(${gameStations.stationLabel})
            FILTER (WHERE ${gameStations.id} IS NOT NULL)`
        }).from(bookings)
            .innerJoin(bookingStations, eq(bookings.id, bookingStations.bookingId))
            .leftJoin(gameStations, eq(bookingStations.gameStationId, gameStations.id))
            .where(and(
                eq(bookings.userId, dbuser.userId),
                gt(bookings.endTime, now),
                lte(bookings.startTime, now),
                eq(bookings.bookingStatus, "confirmed")
            ))
            .groupBy(
                bookings.id,
                bookings.startTime,
                bookings.endTime,
                bookings.userId
            )
            .orderBy(asc(bookings.startTime)).limit(1);

        if (!fetchedData) {
            return {
                success: false,
                message: "No Ongoing Bookings found"
            }
        };
        return {
            success: true,
            data: { ...fetchedData, bookedStations: fetchedData.bookedStations ?? [] },
            totalHoursPlayed: calculateDuration(fetchedData.startTime, fetchedData.endTime) ?? 0
        };
    }
    catch (err) {
        console.error("[getActiveSession]: ", err)
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
};

export const hoursPlayedCount = async (): Promise<{ success: boolean; message?: string; count?: number; totalSessions?: number }> => {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("user");
    if (authError) return authError;
    try {
        const [result] = await db.select({ totalSeconds: sql<number>`coalesce(sum(extract(epoch from (${bookings.endTime} - ${bookings.startTime}))), 0)`.mapWith(Number), totalSessions: count() })
            .from(bookings).where(and(eq(bookings.userId, dbuser.userId), eq(bookings.bookingStatus, "completed")));

        const hours = Math.round(((result?.totalSeconds ?? 0) / 3600) * 10) / 10;
        return { success: true, count: hours, totalSessions: result.totalSessions ?? 0 }
    }
    catch (err) {
        console.error("[hoursPlayedCount]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}
export const getUpcomingBookings = async (): Promise<{ success: boolean; message?: string; data?: UserDashboardBookingItem[]; totalHoursPlayed?: number }> => {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("user");
    if (authError) return authError;

    try {
        const now = new Date();
        const next30Days = new Date(
            now.getTime() + 30 * 24 * 60 * 60 * 1000
        );
        const foundBookings = await db.select({
            id: bookings.id,
            startTime: bookings.startTime,
            endTime: bookings.endTime,
            playersCount: bookings.playersCount,
            bookingStatus: bookings.bookingStatus,
            bookedStations: sql<string[] | null>`
                array_agg(${gameStations.stationLabel})
                FILTER (WHERE ${gameStations.id} IS NOT NULL)
                `
        })
            .from(bookings)
            .innerJoin(bookingStations, eq(bookings.id, bookingStations.bookingId))
            .leftJoin(gameStations, eq(bookingStations.gameStationId, gameStations.id))
            .where(and(
                eq(bookings.bookingStatus, "confirmed"),
                eq(bookings.userId, dbuser.userId),
                gte(bookings.startTime, now),
                lte(bookings.startTime, new Date(next30Days))
            ))
            .groupBy(
                bookings.id,
                bookings.startTime,
                bookings.endTime,
                bookings.userId
            )
            .orderBy(asc(bookings.startTime)).limit(30);
        let totalHours = 0;
        const responseObject: UserDashboardBookingItem[] = foundBookings.map((fb) => {
            return { ...fb, bookedStations: fb.bookedStations ?? [] }
        });
        for (const booking of foundBookings) {
            const hoursPlayed = calculateDuration(booking.startTime, booking.endTime);
            if (hoursPlayed) {
                totalHours += hoursPlayed
            }
        };

        return {
            success: true,
            data: responseObject,
            totalHoursPlayed: totalHours
        }
    }
    catch (err) {
        console.error("[getUpcomingBookings]: ", err);
        return {
            success: false,
            message: "Something went wrong"
        }
    }
};

//Admins Only
export const createWalkInBooking = async (input: offlineBookingInput): Promise<{
    success: boolean;
    message?: string;
    booking?: typeof bookings.$inferSelect;
}> => {
    //Validation
    const { error: zodError, data: InputParsed } = offlineBookingSchema.safeParse(input);
    if (zodError) {
        return {
            success: false,
            message: zodError.message
        }
    };
    if (InputParsed.gameStations.length === 0) {
        return {
            success: false,
            message: "Choose Atleast one station to play"
        }
    }

    //Authentication
    const { error: authError, dbuser } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;

    try {

        //Time Checks
        const now = new Date();
        const walkInGraceWindow = new Date(now.getTime() - 5 * 60 * 1000);
        const convertedStartTime = new Date(InputParsed.startTime);
        const convertedEndTime = new Date(InputParsed.endTime);
        const durationInHours = (convertedEndTime.getTime() - convertedStartTime.getTime()) / (1000 * 60 * 60);

        if (convertedStartTime >= convertedEndTime) {
            return {
                success: false,
                message: "Endtime must be after StartTime"
            }
        };
        if (convertedStartTime < walkInGraceWindow) {
            return {
                success: false,
                message: "StartTime cannot be in the past"
            }
        };
        if (durationInHours < 0.5) {
            return {
                success: false,
                message: "Minimum duration must be 30 minutes"
            }
        };

        //Station Availability
        const requestedStationIds = [...new Set(InputParsed.gameStations.map((s) => s.stationId))];
        if (requestedStationIds.length !== InputParsed.gameStations.length) {
            return {
                success: false,
                message: "Duplicate stations selected"
            }
        };

        const dbRecords = requestedStationIds.length > 0 ?
            await db.select({
                stationId: gameStations.id,
                stationLabel: gameStations.stationLabel,
                frontendLabel: gameStations.frontendLabel,
                isActive: gameStations.isActive,

                //Device Details
                deviceId: devices.id,
                deviceName: devices.deviceName,
                maxPlayers: devices.maxPlayers,
                extraConsolePrice: devices.extraConsolePrice,
                deviceHourlyRate: devices.hourlyRate,

                conflictBookingId: bookings.id,
            })
                .from(gameStations)
                .innerJoin(devices, eq(gameStations.deviceId, devices.id))
                .leftJoin(bookingStations, and(
                    eq(bookingStations.gameStationId, gameStations.id),
                    lt(bookingStations.startTime, convertedEndTime),
                    gt(bookingStations.endTime, convertedStartTime)
                ))
                .leftJoin(bookings, and(
                    eq(bookings.id, bookingStations.bookingId),
                    eq(bookings.isArchived, false),
                    inArray(bookings.bookingStatus, ["hold", "confirmed", "pending"]),
                    or(
                        ne(bookings.bookingStatus, "hold"),
                        gt(bookings.holdExpiresAt, now)
                    )
                ))
                .where(inArray(gameStations.id, requestedStationIds))
            : [];

        if (dbRecords.length === 0 || new Set(dbRecords.map(s => s.stationId)).size !== requestedStationIds.length) {
            return {
                success: false,
                message: "One or more selected Stations do not exist"
            }
        };
        const inactiveStations = dbRecords.filter((s) => !s.isActive);
        if (inactiveStations.length > 0) {
            return {
                success: false,
                message: `Stations Under Maintenance: ${inactiveStations.map((s) => s.frontendLabel).join(", ")}`
            }
        };

        const conflict = dbRecords.find(s => s.conflictBookingId !== null);
        if (conflict) {
            return {
                success: false,
                message: `Station ${conflict.frontendLabel} is already reserved for this time.`
            }
        };

        //Pricing & Players Calculation
        const stationsMapped = new Map(dbRecords.map((s) => [s.stationId, s]));
        let totalPlayers = 0;
        let totalCalculatedAmount = 0;

        for (const item of InputParsed.gameStations) {
            const singleStation = stationsMapped.get(item.stationId)!;

            if (!Number.isInteger(item.playersCount) || item.playersCount <= 0 || item.playersCount > singleStation.maxPlayers) {
                return {
                    success: false,
                    message: `Station ${singleStation.frontendLabel} allows 1 to ${singleStation.maxPlayers} players.`
                };
            };

            totalPlayers += item.playersCount;
            totalCalculatedAmount += durationInHours * Number(singleStation.deviceHourlyRate) * item.playersCount;
        };

        //Redeem Code
        let discount = 0;
        let codeId: string | null = null;

        if (InputParsed.paymentMethod === "coupon_code" && !InputParsed.redeemCode) {
            return {
                success: false,
                message: "Please provide a redeem code"
            }
        };

        if (InputParsed.redeemCode) {
            const [foundCode] = await db.select().from(redeemCode).where(and(
                eq(redeemCode.code, InputParsed.redeemCode),
                eq(redeemCode.codeStatus, "active"),
                gt(redeemCode.validTill, now),
            ));

            if (!foundCode) {
                return {
                    success: false,
                    message: "Invalid or expired redeem code"
                }
            };

            discount = Math.min(totalCalculatedAmount, foundCode.balance);
            codeId = foundCode.id;
        };

        const finalAmount = Math.max(0, totalCalculatedAmount - discount);

        if (InputParsed.paymentMethod === "coupon_code" && finalAmount > 0) {
            return {
                success: false,
                message: "Coupon balance is insufficient for the total amount"
            }
        };

        //Create Booking
        const bookingTransaction = await db.transaction(async (tx) => {
            if (codeId && discount > 0) {
                const [deducted] = await tx.update(redeemCode).set({
                    balance: sql`${redeemCode.balance} - ${discount}`,
                    codeStatus: sql`CASE WHEN ${redeemCode.balance} <= ${discount} THEN 'used'::code_status_enum ELSE 'active'::code_status_enum END`
                }).where(and(
                    eq(redeemCode.id, codeId),
                    eq(redeemCode.codeStatus, "active"),
                    gt(redeemCode.validTill, now),
                    gte(redeemCode.balance, discount)
                )).returning({ id: redeemCode.id });

                if (!deducted) {
                    throw new Error("REDEEM_CODE_UNAVAILABLE");
                }
            }

            const [newBooking] = await tx.insert(bookings).values({
                guestName: InputParsed.guestName,
                guestPhone: InputParsed.guestPhone,
                endTime: convertedEndTime,
                startTime: convertedStartTime,
                totalAmount: totalCalculatedAmount.toFixed(2),
                discountAmount: discount.toFixed(2),
                bookedByAdminId: dbuser.userId,
                bookingSource: "offline",
                bookingStatus: "confirmed",
                paidAmount: input.paidAmount.toFixed(2) ?? finalAmount.toFixed(2),
                playersCount: totalPlayers,
                rewardGranted: false,
                redeemCodeId: codeId,
                paymentMethod: InputParsed.paymentMethod
            }).returning();

            const stationRows: Array<typeof bookingStations.$inferInsert> = InputParsed.gameStations.map((station) => ({
                bookingId: newBooking.id,
                gameStationId: station.stationId,
                startTime: convertedStartTime,
                endTime: convertedEndTime,
                playersCount: station.playersCount
            }));
            await tx.insert(bookingStations).values(stationRows);

            return newBooking;
        });

        await broadCastSeatChange({
            action: "confirmed",
            stationIds: requestedStationIds,
            startTime: convertedStartTime.toISOString(),
            endTime: convertedEndTime.toISOString()
        })

        return {
            success: true,
            booking: bookingTransaction
        };
    }
    catch (err: any) {
        if (err?.message === "REDEEM_CODE_UNAVAILABLE") {
            return {
                success: false,
                message: "Redeem code is invalid, expired, or has insufficient balance."
            };
        }

        const code = err?.code ?? err?.cause?.code;
        if (code === "23P01") {
            return {
                success: false,
                message: "This station was just claimed by someone else. Please try again."
            };
        }

        console.error("[createWalkInBooking]: ", err);
        return {
            success: false,
            message: "Something went wrong while creating walk-in booking."
        }
    }
};

export const getUpcomingBookingsAdmin = async (): Promise<{
    success: boolean;
    message?: string;
    data?: Array<{
        id: string,
        name: string,
        startTime: Date,
        endTime: Date,
        bookedStations: string[]
    }>
}> => {
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;

    try {
        const now = new Date();
        const next12Hours = now.getTime() + 12 * 60 * 60 * 1000;
        const foundBookings = await db.select({
            id: bookings.id,
            guestName: bookings.guestName,
            bookingMethod: bookings.bookingSource,
            userName: profiles.fullName ?? "Anonymous",

            startTime: bookings.startTime,
            endTime: bookings.endTime,

            bookedStations: sql<string[] | null>`
                array_agg(${gameStations.stationLabel})
                FILTER (WHERE ${gameStations.id} IS NOT NULL)
                `
        })
            .from(bookings)
            .innerJoin(bookingStations, eq(bookings.id, bookingStations.bookingId))
            .leftJoin(gameStations, eq(bookingStations.gameStationId, gameStations.id))
            .leftJoin(profiles, eq(bookings.userId, profiles.id))
            .where(and(
                eq(bookings.bookingStatus, "confirmed"),
                gte(bookings.startTime, now),
                lte(bookings.startTime, new Date(next12Hours))
            ))
            .groupBy(
                bookings.id,
                bookings.guestName,
                bookings.bookingSource,
                profiles.fullName,
                bookings.startTime,
                bookings.endTime
            )
            .orderBy(asc(bookings.startTime))
            .limit(3);

        const responseObject = foundBookings.map((b) => {
            const name = b.bookingMethod === "online" ? b.userName : b.guestName;
            return {
                id: b.id,
                name: name ?? "Anonymous",
                startTime: b.startTime,
                endTime: b.endTime,
                bookedStations: b.bookedStations ? b.bookedStations : []
            }
        });

        return {
            success: true,
            data: responseObject
        }
    }
    catch (err) {
        console.error("[getUpcomingBookings]: ", err);
        return {
            success: false,
            message: "Something Went wrong"
        }
    }
};
export type onGoingSessionsResponseObject = {
    deviceType: typeof devices.$inferSelect["type"],
    bookedStationsCount: number | string,
    availableStationsCount: number | string,
};
export const getOngoingSessions = async (): Promise<{
    success: boolean;
    message?: string;
    sessions?: {
        PC: onGoingSessionsResponseObject,
        CONSOLE: onGoingSessionsResponseObject,
        ARCADE: onGoingSessionsResponseObject,
        VR: onGoingSessionsResponseObject
    }
}> => {
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) {
        return {
            success: false,
            message: authError.message,
        }
    };

    try {
        const now = new Date();

        const fetchDevices = await db.select({
            deviceType: devices.type,
            totalStationsCount: sql<number>`count(distinct ${gameStations.id}) filter (where ${gameStations.isActive} = true)::int`,
            bookedStationsCount: sql<number>`count(distinct ${gameStations.id}) filter(where ${bookings.id} is not null and ${gameStations.isActive} = true)::int`
        }).from(devices)
            .leftJoin(gameStations, eq(gameStations.deviceId, devices.id))
            .leftJoin(bookingStations, and(
                eq(bookingStations.gameStationId, gameStations.id),
                lte(bookingStations.startTime, now),
                gt(bookingStations.endTime, now)
            ))
            .leftJoin(bookings, and(
                eq(bookings.id, bookingStations.bookingId),
                eq(bookings.isArchived, false),
                eq(bookings.bookingStatus, "confirmed")
            ))
            .groupBy(devices.type);

        const makeDefault = (
            deviceType: typeof devices.$inferSelect["type"],
        ): onGoingSessionsResponseObject => ({
            deviceType,
            bookedStationsCount: 0,
            availableStationsCount: 0,
        });
        const sessions = {
            PC: makeDefault("pc"),
            CONSOLE: makeDefault("console"),
            ARCADE: makeDefault("arcade"),
            VR: makeDefault("vr"),
        };

        for (const d of fetchDevices) {
            const key = d.deviceType.toUpperCase() as DeviceType;
            sessions[key] = {
                bookedStationsCount: d.bookedStationsCount,
                availableStationsCount: Math.max(0, d.totalStationsCount - d.bookedStationsCount),
                deviceType: d.deviceType
            }
        };

        return {
            success: true,
            sessions
        }
    }
    catch (err) {
        console.error("[getOngoingSession]: ", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};
export const get20DaysUpcomingBookingsAdmin = async (): Promise<{
    success: boolean;
    message?: string;
    data?: Array<{
        id: string,
        name: string,
        startTime: Date,
        endTime: Date,
        bookedStations: string[]
    }>
}> => {
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;

    try {
        const now = new Date();
        const next20Days = new Date(
            now.getTime() + 20 * 24 * 60 * 60 * 1000
        );
        const foundBookings = await db.select({
            id: bookings.id,
            guestName: bookings.guestName,
            bookingMethod: bookings.bookingSource,
            userName: profiles.fullName ?? "Anonymous",

            startTime: bookings.startTime,
            endTime: bookings.endTime,

            bookedStations: sql<string[] | null>`
                array_agg(${gameStations.stationLabel})
                FILTER (WHERE ${gameStations.id} IS NOT NULL)
                `
        })
            .from(bookings)
            .innerJoin(bookingStations, eq(bookings.id, bookingStations.bookingId))
            .leftJoin(gameStations, eq(bookingStations.gameStationId, gameStations.id))
            .leftJoin(profiles, eq(bookings.userId, profiles.id))
            .where(and(
                eq(bookings.bookingStatus, "confirmed"),
                gte(bookings.startTime, now),
                lte(bookings.startTime, new Date(next20Days))
            ))
            .groupBy(
                bookings.id,
                bookings.guestName,
                bookings.bookingSource,
                profiles.fullName,
                bookings.startTime,
                bookings.endTime
            )
            .orderBy(asc(bookings.startTime));

        const responseObject = foundBookings.map((b) => {
            const name = b.bookingMethod === "online" ? b.userName : b.guestName;
            return {
                id: b.id,
                name: name ?? "Anonymous",
                startTime: b.startTime,
                endTime: b.endTime,
                bookedStations: b.bookedStations ? b.bookedStations : []
            }
        });

        return {
            success: true,
            data: responseObject
        }
    }
    catch (err) {
        console.error("[get20DaysUpcomingBookings]: ", err);
        return {
            success: false,
            message: "Something Went wrong"
        }
    }
};

export const getBookingHistoryAdmin = async (pageInput: number): Promise<{
    success: boolean;
    message?: string;
    data?: getBookingHistoryAdminData[]
    nextPage?: number | string | null;
    hasNextPage?: boolean;
}> => {
    const { error: authError } = await resolveAuthenticatedUser("admin");
    if (authError) return authError;

    try {
        const now = new Date();
        const rawPage = Number(pageInput ?? 1);
        const page = Number.isSafeInteger(rawPage) && rawPage >= 1 ? Math.min(rawPage, 50_000) : 1;
        const pageSize = 12;
        const offset = (page - 1) * pageSize;
        const whereCondition = and(
            notInArray(bookings.bookingStatus, ["hold", "pending"]),
            or(
                lt(bookings.endTime, now),
                inArray(bookings.bookingStatus, ["cancelled", "completed"])
            )
        )
        const [data, countResult] = await Promise.all([
            db.select({
                bookingDetails: bookings,
                userDetails: {
                    profileName: profiles.fullName,
                    profilePhone: profiles.phone,
                }
            }).from(bookings)
                .leftJoin(profiles, eq(bookings.userId, profiles.id))
                .where(whereCondition)
                .orderBy(desc(bookings.startTime), desc(bookings.id)).limit(pageSize).offset(offset),

            db.select({ total: count() }).from(bookings).where(whereCondition)
        ]);

        const total = countResult[0]?.total ?? 0;
        const totalPages = Math.ceil(total / pageSize);

        const mappeddata: getBookingHistoryAdminData[] = data.map((b) => {
            return {
                bookingDetails: b.bookingDetails,
                userDetails: {
                    userName: b.userDetails?.profileName?.trim() || b.bookingDetails.guestName?.trim() || null,
                    userPhone: b.userDetails?.profilePhone?.trim() || b.bookingDetails.guestPhone?.trim() || null
                }
            }
        })

        return {
            success: true,
            data: mappeddata,
            hasNextPage: page < totalPages,
            nextPage: page < totalPages ? page + 1 : null
        }
    }
    catch (err) {
        console.error("[getBookingHistoryAdmin]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}