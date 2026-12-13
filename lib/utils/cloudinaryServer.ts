import "server-only";
import cloudinary from "@/lib/setup-files/cloudinary.config";
import { extractCloudinaryPublicId } from "@/lib/utils/imageFunctions";

export async function deleteImageFromCloudinary(
    publicId: string
): Promise<{ success: boolean; result?: string; message?: string }> {
    if (!publicId?.trim()) {
        return { success: false, message: "Missing public_id or URL" };
    }

    const publicIdFinal = publicId.startsWith("http")
        ? extractCloudinaryPublicId(publicId)
        : publicId.trim();

    if (!publicIdFinal) {
        return { success: false, message: "Invalid Cloudinary URL or public_id" };
    }

    try {
        const res = await cloudinary.uploader.destroy(publicIdFinal, {
            invalidate: true,
            resource_type: "image",
        });

        if (res?.result === "ok" || res?.result === "not found") {
            return { success: true, result: res.result };
        }

        return {
            success: true,
            message: `Unexpected Cloudinary response: ${res?.result ?? "unknown"}`,
            result: res?.result,
        };
    } catch (err) {
        console.error("[deleteCloudinaryImage]:", err);
        return { success: false, message: "Failed to delete image from Cloudinary" };
    }
}