"use server";
import { db } from "@/src/index";
import { addFoodInput, type addFoodType } from "@/lib/validations/foodValidation";
import { checkAccountType, isLoggedIn } from "@/lib/actions/authorizationCheck";
import { foodItems } from "@/src/db/schema";
import { eq, inArray, sql } from "drizzle-orm";
import { createClient } from "@/lib/supabase/serverClient";
import { resolveAuthenticatedUser } from "@/lib/utils/helperFunctions";
import { revalidatePath } from "next/cache";
import { extractCloudinaryPublicId } from "@/lib/utils/imageFunctions";
import { deleteImageFromCloudinary } from "@/lib/utils/cloudinaryServer";

export const addItem = async (input: addFoodType): Promise<{
    success: boolean;
    message?: string;
}> => {
    const userLoggedIn = await isLoggedIn();
    if (!userLoggedIn) {
        return { success: false, message: "User Not Logged In" }
    };

    const { isAdmin } = await checkAccountType();
    if (!isAdmin) {
        return { success: false, message: "Forbidden" }
    }

    const { error, data: parsed } = addFoodInput.safeParse(input);
    if (error) {
        return {
            success: false,
            message: error.message
        }
    }

    try {
        await db.insert(foodItems).values({
            name: parsed.name,
            category: parsed.category,
            price: String(parsed.price),
            description: parsed.description,
            imageUrl: parsed.imageUrl,
            serves: parsed.serves
        });

        revalidatePath("/admin/manage/snacks");
        return { success: true }
    }
    catch (err: any) {
        console.error("[addItem]:", err);

        // Postgres unique violation error code
        if (err?.code === "23505") {
            return { success: false, message: "A food item with this name already exists" }
        }

        return { success: false, message: "Server Error" }
    }
};

export const getFoodItems = async (): Promise<Array<typeof foodItems.$inferSelect>> => {
    try {
        const supabase = await createClient();
        const claims = await supabase.auth.getClaims();
        const foods = claims.data?.claims.app_metadata?.account_type === "admin" ? await db.select().from(foodItems) : await db.select().from(foodItems).where(eq(foodItems.isAvailable, true));
        return foods;
    }
    catch (err) {
        console.error("[getFoodItems]:", err);
        return [];
    }
};

export const deleteFoodItems = async (id: string): Promise<{
    success: boolean;
    message?: string;
}> => {
    const user = await isLoggedIn();
    if (!user) {
        return { success: false, message: "Unauthorized" }
    };

    //Checking if user is admin
    const { isAdmin } = await checkAccountType();
    if (!isAdmin) {
        return { success: false, message: "Forbidden" }
    };

    try {
        const [deleted] = await db.delete(foodItems).where(eq(foodItems.id, id)).returning({ imageUrl: foodItems.imageUrl });
        if (!deleted) {
            return {
                success: false,
                message: "FoodItem Not Found"
            }
        }
        if (deleted.imageUrl) {
            const publicId = extractCloudinaryPublicId(deleted.imageUrl);
            await deleteImageFromCloudinary(publicId ?? deleted.imageUrl);
        }
        return {
            success: true
        }
    }

    catch (err) {
        console.error("[deleteFoodItems]:", err);
        return {
            success: false,
            message: "Server Error"
        }
    }
};

export const toggleSnackAvailability = async (id: string): Promise<{
    success: boolean;
    message?: string;
    currentAvailability?: boolean;
}> => {
    try {
        const { error: authError } = await resolveAuthenticatedUser("admin");
        if (authError) return authError;
        const [findSnack] = await db.update(foodItems).set({ isAvailable: sql`NOT ${foodItems.isAvailable}` }).where(eq(foodItems.id, id)).returning({ id: foodItems.id, isAvailable: foodItems.isAvailable });
        if (!findSnack) {
            return {
                success: false,
                message: "Snack Not Found"
            }
        }
        return {
            success: true,
            currentAvailability: findSnack.isAvailable
        }
    }
    catch (err) {
        console.error("[toggleSnackAvailability]: ", err);
        return {
            success: false,
            message: "Something Went wrong"
        }
    }
};

export const bulkToggleSnackAvailability = async (itemIds: string[]): Promise<{
    success: boolean;
    message?: string;
}> => {
    try {
        if (!itemIds || itemIds.length < 1) {
            return {
                success: false,
                message: "Please Select atleast one Item"
            }
        };
        const { error: authError } = await resolveAuthenticatedUser("admin");
        if (authError) return authError;

        const updateSnacks = await db.update(foodItems).set({ isAvailable: sql`NOT ${foodItems.isAvailable}` }).where(inArray(foodItems.id, itemIds)).returning({ id: foodItems.id });
        if (updateSnacks.length === 0) {
            return {
                success: false,
                message: "Snacks Not Found"
            }
        };
        return {
            success: true
        }
    }
    catch (err) {
        console.error("[bulkToggleSnackAvailability]: ", err);
        return {
            success: false,
            message: "Something Went Wrong"
        }
    }
}