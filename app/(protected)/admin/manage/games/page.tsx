"use client";
import { useEffect, useState } from "react";
import type { gameCardProps } from "@/types/gameTypes";
import type { RawgGame } from "@/types/rawgApiTypes";
import { mapRawgGame } from "@/lib/utils/gamesMapper";
import GameCard from "@/app/custom-components/cards/gameCard";

type BrowseGamesResponse = {
  count: number;
  hasNext: boolean;
  hasPrevious: boolean;
  results: RawgGame[];
};

const ManageGames = () => {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchExact, setSearchExact] = useState(false);
  const [searchPrecise, setSearchPrecise] = useState(false);
  const [games, setGames] = useState<gameCardProps[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [totalGamesCount, setTotalGamesCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ page: String(page) });
        const search = searchQuery.trim();
        if (search) qs.set("search", search);

        const res = await fetch(`/api/browsegames?${qs}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            search_precise: searchPrecise,
            search_exact: searchExact,
          }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("request failed");

        const data: BrowseGamesResponse = await res.json();
        setTotalGamesCount(data.count);
        setHasNext(data.hasNext);
        setHasPrevious(data.hasPrevious);
        setGames(data.results.map(mapRawgGame)); // also runs for empty results
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Could not load games. Try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort(); // cancels the old request when inputs change
  }, [page, searchQuery, searchExact, searchPrecise]);

  return (
    <main>
      <section>
        <h1>
          Manage Games (Browse ${totalGamesCount && totalGamesCount.toString()})
        </h1>
        <div className="w-full grid grid-cols-4">
          {games &&
            games.length > 0 &&
            games.map((g) => {
              return <GameCard game={g} />;
            })}
        </div>
      </section>
    </main>
  );
};

export default ManageGames;
