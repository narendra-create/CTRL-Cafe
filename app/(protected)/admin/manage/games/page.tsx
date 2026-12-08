"use client";
import { useEffect, useState } from "react";
import type { gameCardProps } from "@/types/gameTypes";
import type { RawgGame } from "@/types/rawgApiTypes";
import { mapRawgGame } from "@/lib/utils/gamesMapper";
import GameCard from "@/app/custom-components/cards/gameCard";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { getDevices } from "@/lib/controllers/deviceController";
import { toast } from "@/components/ui/toast";
import { DeviceWithStations } from "@/types/deviceTypes";
import ShortDeviceCard from "@/app/custom-components/cards/shortDeviceCard";
import { DeviceType } from "@/types/bookingTypes";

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
  const [Devices, setDevices] = useState<DeviceWithStations[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ page: String(page) });
        const search = searchQuery.trim();
        if (search) qs.set("search", search);
        const deviceResult = await getDevices();
        if (!deviceResult.success && !deviceResult.data) {
          toast.add({
            type: "error",
            description: deviceResult.message!,
          });
        } else {
          setDevices(deviceResult.data!);
        }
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
    <main className="flex flex-col mt-23 md:mt-28 px-1 md:px-25">
      <section className="mb-8 px-2 md:px-0">
        <h1 className="text-4xl md:text-6xl font-bold font-mono">Manage Games</h1>
        <p className="text-xs pl-2 md:text-lg text-gray-400/50">
          Choose Devices first, then the games they should offer
        </p>
      </section>
      <div className="w-full h-full px-[2vw] md:px-[0.8vw] flex flex-col md:flex-row justify-between gap-5 divide-accent/10 divide-x items-start">
        <section className="md:w-[25%] max-h-[60vh] md:max-h-[80vh] overflow-hidden h-full md:pr-3 flex flex-col justify-center">
          <div className="mb-5">
            <h2 className="text-xl md:text-3xl font-semibold">
              <b>1.</b> Devices
            </h2>
            <p className="text-xs md:text-sm text-gray-400/60 pl-1">
              Pick one or more. Chosen games are linked to every selected
              device.
            </p>
          </div>
          <div className="w-full h-full md:max-h-[60vh] flex flex-col gap-2 overflow-auto scrollbar-thin scrollbar-thumb-gray-400/20 pr-2">
            {Devices.length > 0 &&
              Devices.map((d) => {
                const isDeviceSelected = selectedDevicesIds.includes(d.id);
                return (
                  <ShortDeviceCard
                    deviceDetails={{
                      id: d.id,
                      name: d.deviceName,
                      stationsCount: d.game_stations.length,
                      type: d.type.toUpperCase() as DeviceType,
                    }}
                    isSelected={isDeviceSelected}
                    key={d.id}
                    onClick={(id) => {
                      if (isDeviceSelected) {
                        setselectedDevicesIds((prev) =>
                          prev.filter((sd) => sd !== d.id),
                        );
                      } else {
                        setselectedDevicesIds((prev) => [...prev, id]);
                      }
                    }}
                  />
                );
              })}
          </div>
          <div className="border-b border-gray-500 flex justify-between justify-self-end mt-2 md:mt-10 mx-2 pb-3 mb-3">
            <p>
              <span>{selectedDevicesIds.length}</span> of{" "}
              <span>{Devices.length}</span> selected
            </p>
            {selectedDevicesIds.length > 0 && (
              <button
                className="hover:text-destructive focus:text-destructive font-medium"
                onClick={() => {
                  setselectedDevicesIds([]);
                  setselectedGameIds([]);
                }}
              >
                Clear All
              </button>
            )}
          </div>
        </section>
        <section className="flex-1 min-w-0">
          <h1 className="text-xl md:text-3xl font-semibold mb-5">
            <b>2.</b> Browse Games
          </h1>
          <div className="w-full md:mx-auto grid grid-cols-2 md:grid-cols-3 place-items-center gap-y-3 gap-x-1.5 md:gap-x-4 max-h-[60vh] md:max-h-[80vh] py-2 overflow-y-auto md:pr-5">
            {selectedDevicesIds.length === 0 ? (
              <section className="col-span-full w-full h-[calc(60vh-1rem)] md:h-[calc(80vh-1rem)] flex items-center justify-center rounded-xl border border-dashed border-border bg-foreground/5 p-6 text-center">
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
                className="underline-offset-4 underline cursor-pointer"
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
              className="focus:text-accent disabled:text-gray-500 disabled:dark:text-gray-500 focus:border-accent/35 focus:bg-accent/8 hover:text-accent-foreground hover:border-accent/35 hover:bg-accent transition-colors duration-200 ease-out px-2 py-1.5 text-black dark:text-white border border-gray-900 dark:border-gray-600 bg-foreground/8 font-mono rounded-lg flex"
            >
              <span>Next</span>
              <ChevronsRight />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default ManageGames;
