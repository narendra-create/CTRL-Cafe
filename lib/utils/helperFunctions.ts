import "server-only";
import { createClient } from "@/lib/supabase/serverClient";
import { profiles } from "@/src/db/schema";
import { db } from "@/src/index";
import { eq } from "drizzle-orm";
import { AccountType } from "@/types/helperTypes";
import { headers } from "next/headers";
import { isIP } from "node:net";
import { cache } from "react";
import { redirect } from "next/navigation";

/**
 * Reads Supabase JWT claims from the incoming Next.js request cookies.
 * Kept free of try/catch so Next.js DYNAMIC_SERVER_USAGE signals propagate cleanly.
 */
export async function getSessionClaims() {
    const supabase = await createClient();
    return supabase.auth.getClaims();
}

export const resolveAuthenticatedUser = async (allowedRole: AccountType) => {
    const { data: user, error } = await getSessionClaims();

    if (error) return { error: { success: false, message: error.message } };
    if (!user) return { error: { success: false, message: "Please log in first" } };

    try {
        const [dbuser] = await db
            .select({ userId: profiles.id, accountType: profiles.accountType })
            .from(profiles)
            .where(eq(profiles.id, user.claims.sub));

        if (!dbuser) return { error: { success: false, message: "User account not found" } };
        if (dbuser.accountType !== allowedRole) return { error: { success: false, message: `This is a ${allowedRole.toLowerCase()}-only operation` } };

        return { dbuser };
    }
    catch (err) {
        console.error("[resolveAuthenticatedUser]: ", err);
        return { error: { success: false, message: "Unable to verify user account" } };
    }
};

function normalizeIp(raw: string | null | undefined): string | null {
    if (!raw) return null;
    let value = raw.trim();
    // Strip IPv4-mapped IPv6 prefix (e.g. "::ffff:203.0.113.5")
    if (value.toLowerCase().startsWith("::ffff:")) {
        value = value.slice(7);
    }
    // Strip port if proxy sends "1.2.3.4:12345" or "[::1]:12345"
    if (value.startsWith("[")) {
        const endBracket = value.indexOf("]");
        if (endBracket !== -1) value = value.slice(1, endBracket);
    } else if (value.includes(".") && value.includes(":")) {
        value = value.split(":")[0];
    }
    return isIP(value) ? value : null;
}

export async function getClientIp(reqHeaders?: Headers): Promise<string | null> {
    const headersList = reqHeaders ?? (await headers());

    const candidates = [
        headersList.get("x-vercel-forwarded-for")?.split(",")[0],
        headersList.get("cf-connecting-ip"),
        headersList.get("x-real-ip"),
        headersList.get("x-forwarded-for")?.split(",")[0],
    ];

    for (const c of candidates) {
        const validIp = normalizeIp(c);
        if (validIp) return validIp;
    };
    return process.env.NODE_ENV === "development" ? "127.0.0.1" : null;
};

export function getSafeNextUrl(rawNext?: string | string[]): string {
    const value = Array.isArray(rawNext) ? rawNext[0] : rawNext;
    if (!value) return "/";
    if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
        return "/";
    }
    return value;
};

export const requireAuth = cache(async () => {
    const { data, error } = await getSessionClaims();
    if (error || !data?.claims) {
        redirect("/auth/login");
    }
    return data.claims;
});

export const requireAdmin = cache(async () => {
    const claims = await requireAuth();
    const [dbuser] = await db
        .select({ userId: profiles.id, accountType: profiles.accountType })
        .from(profiles)
        .where(eq(profiles.id, claims.sub));
    if (!dbuser || dbuser.accountType !== "admin") {
        redirect("/Dashboard");
    }
    return claims;
});

