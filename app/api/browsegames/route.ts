import { NextResponse, NextRequest } from "next/server";
import type { RawgGamesResponse } from "@/types/rawgApiTypes";
import { getClientIp, resolveAuthenticatedUser } from "@/lib/utils/helperFunctions";
import { checkRateLimit } from "@/lib/utils/rate-limit";

export async function POST(req: NextRequest) {
    const { error: authError, dbuser } = await resolveAuthenticatedUser("admin");
    if (authError) {
        return NextResponse.json(
            { error: authError.message },
            { status: 400 }
        )
    };

    const rl = await checkRateLimit("general", `browseGamesApi:admin:${dbuser.userId}`);
    if (!rl.allowed) {
        return NextResponse.json({ error: `Limit Reached, Retry after ${rl.retryAfterSeconds}` }, { status: 429 })
    };
    const api_key = process.env.RAWG_API_KEY;
    if (!api_key) {
        return NextResponse.json(
            { error: "RAWG api Key is not configured" },
            { status: 500 }
        )
    };
    const body = (await req.json().catch(() => null)) ?? {};

    const requestedPage = Number(
        req.nextUrl.searchParams.get("page") ?? "1"
    );

    const page = Number.isFinite(requestedPage) ? Math.max(1, Math.floor(requestedPage)) : 1;

    const search = req.nextUrl.searchParams.get("search")?.trim();
    const params = new URLSearchParams({
        key: api_key,
        page: String(page),
        page_size: "20",
        ordering: "-added"
    });

    if (search) {
        params.set("search", search);
        if (body.search_precise === true) params.set("search_precise", "true");
        if (body.search_exact === true) params.set("search_exact", "true");
    }

    try {
        const response = await fetch(`https://api.rawg.io/api/games?${params.toString()}`,
            { next: { revalidate: 3600 } }
        );

        if (!response.ok) {
            console.error("RAWG request failed", response.status);
            return NextResponse.json(
                { error: "Unable to fetch games from RAWG" },
                { status: 502 }
            )
        };

        const data: RawgGamesResponse = await response.json();

        return NextResponse.json({
            count: data.count,
            hasNext: data.next !== null,
            hasPrevious: data.previous !== null,
            results: data.results,
        }, { status: 200 });
    }
    catch (err) {
        console.error("RAWG fetch error:", err);

        return NextResponse.json(
            { error: "An error occurred while fetching games." },
            { status: 500 }
        );
    }
}