"use client";
import { useEffect, useState } from "react";
import type { gameCardProps } from "@/types/gameTypes";
import type { RawgGame } from "@/types/rawgApiTypes";
import { mapRawgGame } from "@/lib/utils/gamesMapper";
import GameCard from "@/app/custom-components/cards/gameCard";
import { ChevronsLeft, ChevronsRight } from "lucide-react";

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
  const [totalPagesCount, setTotalPagesCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGameIds, setselectedGameIds] = useState<string[]>([]);
  const [selectedDevicesIds, setselectedDevicesIds] = useState<string[]>([]);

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
        setTotalPagesCount(() => {
          const totalGames = data.count;
          const totalPages = Math.ceil(totalGames / 20);
          return totalPages;
        });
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

  function handleGameChecked(id: string, checked: boolean | undefined) {
    setselectedGameIds((prev) =>
      checked ? [...prev, id] : prev.filter((sg) => sg !== id),
    );
  }

  return (
    <main className="w-full h-full px-[2vw] mt-23 md:mt-28">
      <section className="w-[30%] h-full"></section>
      <section>
        <h1>
          <b>2.</b> Browse Games
        </h1>
        <div className="w-full grid grid-cols-2 md:grid-cols-4 place-items-center gap-y-3 max-h-[60vh] py-2 overflow-y-auto">
          {selectedDevicesIds.length === 0 ? (
            <section className="col-span-full w-full h-[calc(60vh-1rem)] flex items-center justify-center rounded-xl border border-dashed border-border bg-foreground/5 p-6 text-center">
              <p className="font-sans text-sm md:text-base font-medium text-muted-foreground">
                Please select at least one device to add games.
              </p>
            </section>
          ) : loading ? (
            Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="relative w-42 h-80 md:w-90 md:h-145 rounded-xl overflow-hidden animate-pulse bg-muted border border-border flex flex-col items-center justify-center p-4"
              >
                <div className="absolute right-3 top-3 w-4 h-4 md:w-7 md:h-7 rounded bg-foreground/10" />
                <div className="h-5 w-28 md:h-8 md:w-52 rounded-md bg-foreground/10" />
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-4 w-12 md:h-6 md:w-16 rounded-2xl bg-foreground/10" />
                  <div className="h-4 w-12 md:h-6 md:w-16 rounded-2xl bg-foreground/10" />
                </div>
                <div className="mt-5 h-4 w-20 md:h-5 md:w-28 rounded bg-foreground/10" />
                <div className="absolute bottom-5 flex flex-col items-center gap-3">
                  <div className="h-3 w-24 md:h-4 md:w-40 rounded bg-foreground/10" />
                  <div className="h-3 w-20 md:h-4 md:w-28 rounded bg-foreground/10" />
                </div>
              </div>
            ))
          ) : (
            games &&
            games.length > 0 &&
            games.map((g) => {
              return (
                <GameCard game={g} key={g.id} onCheck={handleGameChecked} />
              );
            })
          )}
        </div>
        <div className="flex items-center justify-center gap-3 my-3">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1 || selectedDevicesIds.length === 0}
            className="focus:text-accent disabled:text-gray-500 disabled:dark:text-gray-500 focus:border-accent/35 focus:bg-accent/8 hover:text-accent hover:border-accent/35 hover:bg-accent transition-colors duration-200 ease-out px-2 py-1.5 text-black dark:text-white border border-gray-900 dark:border-gray-600 bg-foreground/8 font-mono rounded-lg flex"
          >
            <ChevronsLeft />
            <span>{"Prev"}</span>
          </button>
          <p className="align-middle text-center font-sans mx-2 text-accent font-bold">
            <span>PAGE</span>{" "}
            <span className="underline-offset-4 underline">{page}</span>{" "}
            <span>OF</span>
            &nbsp;
            <a
              onClick={() => {
                if (selectedDevicesIds.length > 0) {
                  setPage(totalPagesCount ?? 1);
                }
              }}
              className="underline-offset-4 underline"
            >
              {totalPagesCount}
            </a>
          </p>
          <button
            disabled={
              page === totalPagesCount || selectedDevicesIds.length === 0
            }
            onClick={() =>
              setPage((prev) => Math.min(prev + 1, totalPagesCount ?? 1))
            }
            className="focus:text-accent disabled:text-gray-500 disabled:dark:text-gray-500 focus:border-accent/35 focus:bg-accent/8 hover:text-accent hover:border-accent/35 hover:bg-accent transition-colors duration-200 ease-out px-2 py-1.5 text-black dark:text-white border border-gray-900 dark:border-gray-600 bg-foreground/8 font-mono rounded-lg flex"
          >
            <span>Next</span>
            <ChevronsRight />
          </button>
        </div>
      </section>
    </main>
  );
};

export default ManageGames;
