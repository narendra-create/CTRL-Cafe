"use server";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/serverClient";
import { getClientIp } from "@/lib/utils/helperFunctions";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { redis } from "@/lib/setup-files/redis";

async function getOrigin(): Promise<string> {
    const h = await headers();
    const origin = h.get("origin");
    if (origin) return origin;
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? "https";
    return host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "");
};

export async function loginAction(email: string, password: string): Promise<{
    success: boolean;
    error?: string;
}> {
    const normalizedEmail = email.trim().toLowerCase();
    const ip = await getClientIp();
    const [ipRl, emailRL] = await Promise.all([
        checkRateLimit("auth", `login:ip:${ip}`),
        checkRateLimit("auth", `login:email:${normalizedEmail}`)
    ]);
    if (!ipRl.allowed || !emailRL.allowed) {
        const wait = Math.max(ipRl.retryAfterSeconds, emailRL.retryAfterSeconds);
        return { success: false, error: `Limit Reached, Try again after ${wait}s` };
    };

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password
    });

    if (error) return { success: false, error: error.message };
    return { success: true }
};

export async function registerAction(input: { name: string, email: string, password: string }): Promise<{
    success: boolean;
    error?: string;
}> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const verifiedKey = `otp-verified:${normalizedEmail}`;
    const isVerified = await redis.get(verifiedKey);
    if (!isVerified) {
        return {
            success: false,
            error: "Please Verify your email with OTP first"
        }
    }
    const ip = await getClientIp();
    const [ipRl, emailRl] = await Promise.all([
        checkRateLimit("auth", `register: ip:${ip} `),
        checkRateLimit("auth", `register: email:${normalizedEmail} `),
    ]);
    if (!ipRl.allowed || !emailRl.allowed) {
        const wait = Math.max(ipRl.retryAfterSeconds, emailRl.retryAfterSeconds);
        return { success: false, error: `Limit Reached, Try again after ${wait} s` };
    };

    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: input.password,
        options: { data: { name: input.name } }
    });

    if (error) return { success: false, error: error.message };
    await redis.del(verifiedKey);
    return {
        success: true
    }
};

export async function forgotPasswordAction(email: string): Promise<{
    success: boolean;
    error?: string;
}> {
    const normalizedEmail = email.trim().toLowerCase();
    const ip = await getClientIp();
    const [ipRl, emailRl] = await Promise.all([
        checkRateLimit("auth", `forgotPassword: ip:${ip} `),
        checkRateLimit("auth", `forgotPassword: email:${normalizedEmail} `),
    ]);
    if (!ipRl.allowed || !emailRl.allowed) {
        const wait = Math.max(ipRl.retryAfterSeconds, emailRl.retryAfterSeconds);
        return { success: false, error: `Limit Reached, Try again after ${wait} s` };
    };

    const origin = await getOrigin();
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${origin} /auth/callback ? next = /auth/update - password`
    });

    if (error) return { success: false, error: error.message };
    return { success: true }
};

export async function changePasswordAction(currentPassword: string, newPassword: string): Promise<{
    success: boolean;
    error?: string;
}> {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    const userEmail = claimsData?.claims?.email;

    if (!userId || !userEmail) {
        return {
            success: false,
            error: "Please log in first"
        }
    };

    const rl = await checkRateLimit("auth", `changePW: user:${userId} `);
    if (!rl.allowed) {
        return { success: false, error: `Limit Reached, Try again after ${rl.retryAfterSeconds} s` }
    };

    const { error: signInError } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: currentPassword
    });

    if (signInError) {
        return {
            success: false,
            error: "Current Password is Incorrect"
        }
    };

    const { error: updatePWError } = await supabase.auth.updateUser({
        password: newPassword
    });

    if (updatePWError) {
        return { success: false, error: updatePWError.message }
    };

    return { success: true }
};

export async function linkAccountServerAction(
    provider: "google" | "discord",
    method: "connect" | "disconnect"
) {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    if (!userId) return { success: false, error: "Please log in first." };
    const rl = await checkRateLimit("auth", `linkAccount: user:${userId} `);
    if (!rl.allowed) {
        return { success: false, error: `Limit Reached, Try again after ${rl.retryAfterSeconds} s` };
    }
    if (method === "connect") {
        const origin = await getOrigin();
        const { data, error } = await supabase.auth.linkIdentity({
            provider,
            options: { redirectTo: `${origin} /auth/callback ? next =/settings` },
        });
        if (error || !data?.url) {
            return { success: false, error: error?.message ?? "Unable to connect" };
        }
        // On server, linkIdentity returns the OAuth URL instead of redirecting
        return { success: true, url: data.url };
    }
    const { data, error: idError } = await supabase.auth.getUserIdentities();
    if (idError) return { success: false, error: "Could not fetch connected accounts." };
    const identity = data.identities.find((id) => id.provider === provider);
    if (!identity) return { success: false, error: `No ${provider} account found to disconnect.` };
    const { error: unlinkError } = await supabase.auth.unlinkIdentity(identity);
    await supabase.auth.refreshSession();
    if (unlinkError) return { success: false, error: unlinkError.message };
    return { success: true };
};

export async function updatePasswordAction(newPassword: string): Promise<{
    success: boolean;
    error?: string;
}> {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims?.sub;
    const userEmail = claimsData?.claims?.email;
    const ip = await getClientIp();
    const key = userId ?? userEmail;
    const type = userId ? "userId" : userEmail ? "email" : "ip";
    let scopeKey = `updatePasswordViaLink:${type}:${key ? key : ip}`;
    if (userId) {
        scopeKey = `updatePasswordViaLink:userId:${userId}:ip:${ip}`
    };
    const rl = await checkRateLimit("auth", scopeKey);
    if (!rl.allowed) {
        return {
            success: false,
            error: `Limit Reached, Try again after ${rl.retryAfterSeconds}s`
        }
    }
    const { error } = await supabase.auth.updateUser({
        password: newPassword,
    });

    if (error) return { success: false, error: error.message };
    return { success: true }
}