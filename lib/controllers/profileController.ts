"use server";
import { getSessionClaims, resolveAuthenticatedUser } from "@/lib/utils/helperFunctions";
import { UpdateProfileInput, updateProfileSchema } from "@/lib/validations/profileValidation";
import { profiles } from "@/src/db/schema";
import { db } from "@/src/index";
import { eq } from "drizzle-orm";

export const getCurrentPoints = async (): Promise<number | null> => {
    const { dbuser, error: authError } = await resolveAuthenticatedUser("user");
    if (authError) return null;

    try {
        const [user] = await db.select({ points: profiles.rewardPoints }).from(profiles).where(eq(profiles.id, dbuser.userId));
        if (!user) return null;

        return Number(user.points);
    }
    catch (err) {
        console.error("[getCurrentPoints]: ", err);
        return null;
    }
};

export const getProfileDetails = async (): Promise<{
    success: boolean;
    message?: string;
    data?: typeof profiles.$inferSelect;
    email?: string;
    providers?: string[];
}> => {
    const { data: userData, error: claimsError } = await getSessionClaims();
    if (claimsError || !userData?.claims) {
        return {
            success: false,
            message: "Unauthenticated"
        }
    };

    try {
        const [userdetails] = await db.select().from(profiles).where(eq(profiles.id, userData.claims.sub)).limit(1);

        if (!userdetails) {
            return {
                success: false,
                message: "User Not Found"
            }
        };

        return {
            success: true,
            data: userdetails,
            email: userData.claims.email,
            providers: userData.claims.app_metadata?.providers
        }
    }
    catch (err) {
        console.error("[getProfileDetails]: ", err);
        return {
            success: false,
            message: "Something Went wrong while fetching profile"
        }
    }
};

export const updateProfile = async (input: UpdateProfileInput): Promise<{
    success: boolean;
    message?: string;
    data?: typeof profiles.$inferSelect
}> => {
    const { data: claimsData } = await getSessionClaims();
    if (!claimsData?.claims?.sub) {
        return { success: false, message: "Unauthorized" };
    };

    const userId = claimsData.claims.sub;
    const { error: zodError, data, success: zodsuccess } = updateProfileSchema.safeParse(input);
    if (!zodsuccess) {
        return {
            success: false,
            message: zodError.message
        }
    };

    try {
        const [updatedProfile] = await db.update(profiles).set({
            avatarUrl: data.avatarUrl,
            dateOfBirth: data.dateOfBirth && data.dateOfBirth.trim() !== "" ? data.dateOfBirth : null,
            fullName: data.fullName,
            phone: data.phone,
            gender: data.gender,
        }).where(eq(profiles.id, userId)).returning();

        return {
            success: true,
            data: updatedProfile
        }
    }
    catch (err) {
        console.error("[updateProfile]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
};

export const deleteProfile = async (): Promise<{
    success: boolean;
    message?: string;
}> => {
    const { data: claimsData } = await getSessionClaims();
    if (!claimsData?.claims?.sub) {
        return {
            success: false,
            message: "Please Log in first"
        }
    };

    try {
        const [findUserInDB] = await db.select({ deletedAt: profiles.deletedAt, id: profiles.id }).from(profiles).where(eq(profiles.id, claimsData.claims.sub));
        if (!findUserInDB) {
            return {
                success: false,
                message: "User Not Found"
            }
        };
        if (findUserInDB.deletedAt) {
            return {
                success: false,
                message: "Already Deleted"
            }
        };

        const now = new Date();

        await db.update(profiles).set({
            fullName: "Deleted User",
            phone: null,
            avatarUrl: null,
            dateOfBirth: null,
            gender: null,
            rewardPoints: 0,
            deletedAt: now
        }).where(eq(profiles.id, findUserInDB.id));

        return {
            success: true
        }
    }
    catch (err) {
        console.error("[deleteProfile]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
};