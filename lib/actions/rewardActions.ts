import { db } from "@/src/index";
import { bookings, profiles, redeemCode } from "@/src/db/schema";
import { and, eq, gt, gte, sql } from "drizzle-orm";
import { generateRedeemCode } from "@/lib/utils/tools";
import { createClient } from "@/lib/supabase/serverClient";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { getClientIp } from "@/lib/utils/helperFunctions";

//Helping Functions
export const addPoints = async (userId: string, bookingId: string): Promise<{
    success: boolean;
    message?: string;
    currentPoints?: string;
}> => {
    try {
        const result = await db.transaction(async (tx) => {
            const [booking] = await tx.update(bookings).set({ rewardGranted: true }).where(and(
                eq(bookings.id, bookingId),
                eq(bookings.rewardGranted, false) //Prevents race condition
            )).returning({ id: bookings.id });

            if (!booking) return { success: false, message: "Points already granted for this booking" };

            const [profileresult] = await tx.update(profiles).set({
                rewardPoints: sql`${profiles.rewardPoints} + 10`
            }).where(eq(profiles.id, userId)).returning({ currentPoints: profiles.rewardPoints });

            return {
                success: true,
                currentPoints: String(profileresult.currentPoints)
            }
        });

        return result;
    }
    catch (err) {
        console.error("[addPoints server action]: ", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const redeemPoints = async (userId: string): Promise<{
    success: boolean;
    code?: string;
    validtill?: Date;
    currentPoints?: string;
    message?: string;
}> => {
    const [findUser] = await db.select({ availablePoints: profiles.rewardPoints, id: profiles.id }).from(profiles).where(eq(profiles.id, userId));
    const ip = await getClientIp();
    const rl = await checkRateLimit("redeemCheck", `redeemPoints:userId:${findUser.id}:ip:${ip}`);
    if (!rl.allowed) {
        return {
            success: false,
            message: `Limit Reached, Try again After ${rl.retryAfterSeconds}s`
        }
    };
    if (!findUser) return { success: false, message: "User Not Found" };
    if (findUser.availablePoints < 65) {
        return {
            success: false,
            message: "Minimum 65 points required"
        }
    };

    try {
        const sixMonthsFromNow = new Date();
        sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);
        const generatedCode = generateRedeemCode();

        const result = await db.transaction(async (tx) => {
            const [updatedProfile] = await tx.update(profiles)
                .set({ rewardPoints: sql`${profiles.rewardPoints} - 65` })
                .where(eq(profiles.id, findUser.id))
                .returning({ pointsLeft: profiles.rewardPoints });

            const [newcode] = await tx.insert(redeemCode).values({
                code: generatedCode,
                generatedById: findUser.id,
                validTill: sixMonthsFromNow,
                balance: 90,
                codeStatus: "active",
            }).returning();

            return {
                pointsLeft: updatedProfile.pointsLeft,
                redeemCode: newcode
            }
        });

        return {
            success: true,
            code: result.redeemCode.code,
            validtill: result.redeemCode.validTill,
            currentPoints: result.pointsLeft.toString()
        };
    }
    catch (err) {
        console.error("[redeemPoints server action]: ", err);
        return {
            success: false,
            message: "Server Error"
        };
    }
};

export const getMyRedeemCodes = async (): Promise<{
    success: boolean;
    message?: string;
    codes?: Array<typeof redeemCode.$inferSelect>
}> => {
    try {
        const supabase = await createClient();
        const claims = await supabase.auth.getClaims();
        if (!claims.data) {
            return {
                success: false,
                message: "Please Log In first"
            }
        };

        const [user] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.id, claims.data.claims.sub)).limit(1);
        if (!user) {
            return {
                success: false,
                message: "User Not Found"
            }
        };
        const codes = await db.select().from(redeemCode).where(eq(redeemCode.generatedById, user.id));

        return {
            success: true,
            codes: codes
        }
    }
    catch (err) {
        console.error("[getMyRedeemCodes]: ", err);
        return {
            success: true,
            message: "Something Went Wrong"
        }
    }
};

export const checkRedeemCode = async (code: string): Promise<{
    success: boolean;
    message?: string;
    currentPoints?: number | string;
}> => {
    try {
        const ip = await getClientIp();
        const rl = await checkRateLimit("redeemCheck", `checkRedeemCode:ip:${ip}`);
        if (!rl.allowed) {
            return {
                success: false,
                message: `Limit Reached, Try after ${rl.retryAfterSeconds}s`
            }
        };
        const inputCode = code.trim().toUpperCase();
        if (!inputCode) {
            return {
                success: false,
                message: "Please Enter a valid code"
            }
        };

        const now = new Date();
        const [codeFound] = await db.select().from(redeemCode).where(and(
            eq(redeemCode.code, inputCode),
            eq(redeemCode.codeStatus, "active"),
            gt(redeemCode.validTill, now)
        ));

        if (!codeFound) {
            return {
                success: false,
                message: "Code Not Found"
            }
        };

        return {
            success: true,
            currentPoints: codeFound.balance
        };
    }
    catch (err) {
        console.error("[checkRedeemCode]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}