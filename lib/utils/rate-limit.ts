import "server-only";
import { redis } from "@/lib/setup-files/redis";
import { Ratelimit, type Duration } from "@upstash/ratelimit";

const ephemeralCache = new Map<string, number>();

const POLICY_CONFIG = {
    otpSend: { tokens: 3, window: "10 m", failClosed: true },
    otpVerify: { tokens: 5, window: "10 m", failClosed: true },
    auth: { tokens: 5, window: "1 m", failClosed: true },
    redeemCheck: { tokens: 8, window: "1 m", failClosed: true },
    booking: { tokens: 5, window: "1 m", failClosed: false },
    paymentVerify: { tokens: 10, window: "1 m", failClosed: false },
    general: { tokens: 30, window: "1 m", failClosed: false },
    sensitiveAction: { tokens: 4, window: "1 m", failClosed: true }
} as const satisfies Record<string, { tokens: number; window: Duration; failClosed: boolean }>;

export type RateLimitAction = keyof typeof POLICY_CONFIG;

const limiters = Object.fromEntries(
    Object.entries(POLICY_CONFIG).map(([action, cfg]) => [
        action,
        new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(cfg.tokens, cfg.window),
            prefix: `ctrl-cafe:rl:${action}`,
            timeout: 2000
        }),
    ])
) as Record<RateLimitAction, Ratelimit>;

export async function checkRateLimit(action: RateLimitAction, scopeKey: string): Promise<{
    allowed: any,
    retryAfterSeconds: number;
    headers: any
}> {
    const limiter = limiters[action];
    const { failClosed } = POLICY_CONFIG[action];
    try {
        const res = await limiter.limit(scopeKey);
        const retryAfterSeconds = Math.max(1, Math.ceil((res.reset - Date.now()) / 1000));

        return {
            allowed: res.success,
            retryAfterSeconds,
            headers: {
                "X-RateLimit-Limit": String(res.limit),
                "X-RateLimit-Remaining": String(res.remaining),
                "X-RateLimit-Reset": String(res.reset),
                ...(res.success ? {} : { "Retry-After": String(retryAfterSeconds) })
            }
        };
    }
    catch (err) {
        console.error(`[RateLimit:${action}]`, err);
        if (failClosed) {
            return {
                allowed: false,
                retryAfterSeconds: 60,
                headers: { "Retry-After": "60" }
            };
        };
        return { allowed: true, retryAfterSeconds: 0, headers: {} }
    }
}