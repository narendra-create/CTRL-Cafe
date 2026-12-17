import "server-only";
import { redis } from "@/lib/setup-files/redis";
import { Ratelimit } from "@upstash/ratelimit";

const ephemeralCache = new Map<string, number>();

export const bookingRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "1 m"),
    prefix: "ctrl-cafe:ratelimit:booking"
});

export const authRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "1 m"),
    prefix: "ctrl-cafe:ratelimit:auth"
});

export const generalRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, "1 m"),
    prefix: "ctrl-cafe:ratelimit:general"
});

export const checkingRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(8, "1 m"),
    prefix: "ctrl-cafe:ratelimit:checking"
});