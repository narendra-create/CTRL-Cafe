import cloudinary from "@/lib/setup-files/cloudinary.config";

export async function uploadToCloudinary(file: File, type: "food" | "device" | "profile_picture") {
    if (!file.type.startsWith("image/")) {
        throw new Error("Please Select a image file")
    };

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must be under 5MB.");
    };

    let folder: string;
    let publicId: string;
    if (type === "device") {
        folder = "ctrl-cafe/devices"
        publicId = `device-${crypto.randomUUID()}`
    }
    else if (type === "food") {
        folder = "ctrl-cafe/snacks"
        publicId = `snack-${crypto.randomUUID()}`
    }
    else if (type === "profile_picture") {
        folder = "ctrl-cafe/profile_pictures"
        publicId = `pro-pic-${crypto.randomUUID()}`
    }
    else {
        folder = `ctrl-cafe/${type}`
        publicId = `${type}-${crypto.randomUUID()}`
    };

    const signRes = await fetch("/api/cloudinary-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            folder,
            public_id: publicId
        })
    });

    const signData = await signRes.json();
    if (!signRes.ok) {
        throw new Error(signData.error ?? "Failed to sign upload.")
    };

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    if (!cloudName) {
        throw new Error("Missing NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME.");
    };
    // api_key: 1234

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    formData.append("timestamp", signData.timestamp);
    formData.append("public_id", publicId);
    formData.append("signature", signData.signature);
    formData.append("api_key", process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY!);

    const upload = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData
    });
    const uploadData = await upload.json();

    if (!upload.ok) {
        throw new Error(uploadData.error?.message ?? "Cloudinary upload failed.");
    };

    return uploadData.secure_url as string;
};

export function extractCloudinaryPublicId(imageUrl: string): string | null {
    try {
        const parsed = new URL(imageUrl);
        if (parsed.hostname !== "res.cloudinary.com") return null;
        // Matches: /<cloud_name>/image/upload/(optional transforms/)(optional v123/)<public_id>.<ext>
        const match = parsed.pathname.match(
            /\/(?:image|video|raw)\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(.+)\.[^.]+$/,
        );
        return match?.[1] ?? null;
    } catch {
        return null;
    }
}

export async function deleteImageFromCloudinary(publicId: string): Promise<{ success: boolean; result?: string; message?: string }> {
    if (!publicId?.trim()) {
        return { success: false, message: "Missing public_id or URL" };
    };

    const publicIdfinal = publicId.startsWith("http")
        ? extractCloudinaryPublicId(publicId)
        : publicId.trim();

    if (!publicIdfinal) {
        return {
            success: false,
            message: "publicId can't be null",
            result: "skipped"
        }
    }

    try {
        const res = await cloudinary.uploader.destroy(publicIdfinal, {
            invalidate: true,
            resource_type: "image"
        });

        if (res?.result === "ok" || res?.result === "not found") {
            return { success: true, result: res.result };
        };

        return {
            success: true,
            message: `Unexpected Cloudinary response: ${res?.result ?? "unknown"}`,
            result: res?.result
        }
    } catch (err) {
        console.error("[deleteCloudinaryImage]:", err);
        return { success: false, message: "Failed to delete image from Cloudinary" };
    }
}