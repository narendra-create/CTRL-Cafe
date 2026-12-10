import type { RawgGame } from "@/types/rawgApiTypes";
import type { gameCardProps } from "@/types/gameTypes";

export function mapRawgGame(rg: RawgGame): gameCardProps {
    return {
        id: String(rg.id),
        gameApiId: String(rg.id),
        name: rg.name,
        imageUrl: rg.background_image ?? "/game-card-placeholder.webp",
        genre: rg.genres.map((g) => g.name),
        rating: rg.rating,
        releaseYear: rg.released ? rg.released.slice(0, 4) : null,
        parentPlatforms: rg.parent_platforms?.map((p) => p.platform.name) ?? [],
        platforms: rg.platforms?.map((p) => p.platform.name) ?? [],
    };
}