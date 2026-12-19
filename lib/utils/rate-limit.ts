import "server-only";
import { redis } from "@/lib/setup-files/redis";
import { Ratelimit, type Duration } from "@upstash/ratelimit";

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

type RateLimitResponse = {
    allowed: boolean,
    retryAfterSeconds: number;
    headers: Record<string, string>
}

function onLimiterFailure(action: RateLimitAction, failClosed: boolean, detail: unknown): RateLimitResponse {
    console.error(`[RateLimit:${action}]`, detail);
    if (failClosed) {
        return {
            allowed: false,
            retryAfterSeconds: 60,
            headers: { "Retry-After": "60" } satisfies Record<string, string>
        };
    };
    return {
        allowed: true,
        retryAfterSeconds: 0,
        headers: {} satisfies Record<string, string>
    }
}

export async function checkRateLimit(action: RateLimitAction, scopeKey: string): Promise<RateLimitResponse> {
    const limiter = limiters[action];
    const { failClosed } = POLICY_CONFIG[action];
    try {
        const res = await limiter.limit(scopeKey);
        if (res.reason === "timeout") {
            return onLimiterFailure(action, failClosed, "Upstash Timeout")
        };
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
        return onLimiterFailure(action, failClosed, err);
    }
}