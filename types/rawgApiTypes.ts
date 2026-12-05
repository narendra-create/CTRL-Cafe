// types/rawg.ts

export type RawgGenre = {
    id: number;
    name: string;
};

export type RawgPlatformEntry = {
    platform: {
        id: number;
        name: string;
    };
};

// parent_platforms uses the same { platform: {...} } shape as platforms
export type RawgParentPlatformEntry = RawgPlatformEntry;

export type RawgGame = {
    id: number;
    slug: string;
    name: string;
    released: string | null;          // "2013-09-17", null for TBA games
    background_image: string | null;  // can be null
    rating: number;                   // 0-5
    genres: RawgGenre[];
    platforms: RawgPlatformEntry[] | null;
    parent_platforms: RawgParentPlatformEntry[] | null;
};

export type RawgGamesResponse = {
    count: number;
    next: string | null;
    previous: string | null;
    results: RawgGame[];
};

export type RawgGamesQuery = {
    page?: number;
    page_size?: number;
    search?: string;
    search_precise?: boolean;
    search_exact?: boolean;
};