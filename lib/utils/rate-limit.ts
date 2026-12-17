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