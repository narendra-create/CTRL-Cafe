"use server";
import { resendClient } from "@/lib/setup-files/resend-client";
import { redis } from "@/lib/setup-files/redis";
import { getkey, generateOTP } from "@/lib/utils/tools";
import { otpVerificationEmail } from "@/app/_custom-components/email-templates/otp-verification";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export async function sendOtp(email: string, name?: string): Promise<{ success: boolean; error?: string }> {
    //Checking if email is correct
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { success: false, error: "Invalid email address." };
    };
    const rl = await checkRateLimit("otpSend", `sendOtp:email:${normalizedEmail}`);
    if (!rl.allowed) {
        return {
            success: false,
            error: `Limit Reached, Try again After ${rl.retryAfterSeconds}s`
        }
    };

    //Generating 6 digit otp
    const otp = generateOTP();

    //Storing otp
    const rediskey = getkey("otp", normalizedEmail);
    await redis.set(rediskey, otp, { ex: 600 });

    //Sending in email
    const { html, text, subject } = otpVerificationEmail({
        otp: otp,
        expiresInMinutes: 10,
        userName: name ?? email
    });

    try {
        const { error } = await resendClient.emails.send({
            to: email,
            from: process.env.FROM_EMAIL ?? "CTRL-CAFE <onboarding@resend.dev>",
            html: html,
            subject: subject,
            text: text
        });

        if (error) {
            await redis.del(rediskey);
            return { success: false, error: "Failed to send email. Try again." };
        };

        return { success: true }
    }
    catch {
        await redis.del(rediskey);
        return { success: false, error: "Failed to send email. Try again." };
    }
};

export async function verifyOtp(otp: string, email: string): Promise<{ success: boolean; error?: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const rediskey = getkey("otp", normalizedEmail);

    const rl = await checkRateLimit("otpVerify", `verifyOtp:email:${normalizedEmail}`);
    if (!rl.allowed) {
        return {
            success: false,
            error: `Limit Reached, Try again After ${rl.retryAfterSeconds}s`
        }
    };
    const stored = await redis.get(rediskey);
    if (!stored) {
        return { success: false, error: "Code expired or was never sent. Request a new one." };
    };

    if (String(stored) !== otp.trim()) {
        return { success: false, error: "Incorrect code. Try again." };
    };

    await redis.del(rediskey);
    await redis.set(`otp-verified:${normalizedEmail}`, "1", { ex: 600 });
    return { success: true };
}