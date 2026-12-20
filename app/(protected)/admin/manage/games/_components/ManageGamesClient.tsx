"use client";
import { useEffect, useState } from "react";
import type { gameCardProps } from "@/types/gameTypes";
import type { RawgGame } from "@/types/rawgApiTypes";
import { mapRawgGame } from "@/lib/utils/gamesMapper";
import GameCard from "@/app/_custom-components/cards/gameCard";
import { ChevronsLeft, ChevronsRight, CircleAlert, X } from "lucide-react";
import { toast } from "@/components/ui/toast";
import type { DeviceWithInstalledGames } from "@/types/gameTypes";
import ShortDeviceCard from "@/app/_custom-components/cards/shortDeviceCard";
import type { DeviceType } from "@/types/bookingTypes";
import { useDebounce } from "@/lib/utils/hooks";
import {
  getDeviceGames,
  linkGames,
  unLinkGames,
} from "@/lib/controllers/gameController";

type BrowseGamesResponse = {
  count: number;
  hasNext: boolean;
  hasPrevious: boolean;
  results: RawgGame[];
};

interface GamesPayloadType {
  gameName: string;
  gameGenre: string[];
  imageUrl: string;
  releaseYear: number | null;
}

export type SelectedGamesStateType = GamesPayloadType & { rawgGameId?: string };

const ManageGamesClient = () => {
  const [page, setPage] = useState(1);
  const [searchExact, setSearchExact] = useState(false);
  const [searchPrecise, setSearchPrecise] = useState(false);
  const [games, setGames] = useState<gameCardProps[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [totalPagesCount, setTotalPagesCount] = useState<number | null>(null);
  const [gamesLoading, setGamesLoading] = useState(false);
  const [gameLinkingLoading, setgameLinkingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGames, setselectedGames] = useState<SelectedGamesStateType[]>(
    [],
  );
  const [selectedDevicesIds, setselectedDevicesIds] = useState<string[]>([]);
  const [Devices, setDevices] = useState<DeviceWithInstalledGames[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 500);
  const [actionMode, setActionMode] = useState<"link" | "unlink">("link");

  // For reseting page to 1 when user searched a game to avoid page 40 while available pages are 5
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, searchExact, searchPrecise]);
  // Fetching devices
  useEffect(() => {
    (async () => {
      const result = await getDeviceGames();
      if (!result.success || !result.data) {
        const message = result.message ?? "Could not load devices. Try again.";
        toast.add({ type: "error", description: message });
        setError(message);
        return;
      }
      setDevices(result.data);
    })();
  }, []);
  // Fetching games
  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setGamesLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams({ page: String(page) });
        const search = debouncedSearch.trim();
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
          const totalPages = Math.min(Math.ceil(totalGames / 20), 40);
          return totalPages;
        });
        setHasNext(data.hasNext);
        setHasPrevious(data.hasPrevious);
        setGames(data.results.map(mapRawgGame)); // also runs for empty results
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Could not load games. Try again.");
      } finally {
        if (!controller.signal.aborted) setGamesLoading(false);
      }
    }

    load();
    return () => controller.abort(); // cancels the old request when inputs change
  }, [page, debouncedSearch, searchExact, searchPrecise]);

  function handleActionModeChange(mode: "link" | "unlink") {
    setActionMode(mode);
    setError(null);
    setselectedGames([]);
    if (mode === "unlink") {
      setselectedDevicesIds((prev) => prev.slice(0, 1));
    }
  }

  function handleGameChecked(
    gameDetails: SelectedGamesStateType,
    checked: boolean | undefined,
  ) {
    setselectedGames((prev) =>
      checked
        ? [...prev, gameDetails]
        : prev.filter((sg) => sg.rawgGameId !== gameDetails.rawgGameId),
    );
  }

  const selectedUnlinkDevice =
    actionMode === "unlink" && selectedDevicesIds.length === 1
      ? Devices.find((d) => d.id === selectedDevicesIds[0])
      : undefined;

  const areSelectedGamesLinkedForUnlink =
    Boolean(selectedUnlinkDevice) &&
    selectedGames.length > 0 &&
    selectedGames.every((sg) =>
      selectedUnlinkDevice!.installedGames.some(
        (ig) => ig.rawgGameId === sg.rawgGameId,
      ),
    );

  async function handleSubmit() {
    setgameLinkingLoading(true);
    setError(null);
    try {
      let result: { success: boolean; message?: string };

      if (actionMode === "link") {
        result = await linkGames({
          deviceIds: selectedDevicesIds,
          games: selectedGames,
        });
      } else {
        if (!selectedUnlinkDevice || !areSelectedGamesLinkedForUnlink) {
          const message =
            "Selected games must already be linked to the chosen device.";
          toast.add({
            type: "error",
            description: message,
          });
          setError(message);
          return;
        }
        const gameIds = selectedUnlinkDevice.installedGames
          .filter((ig) =>
            selectedGames.some((sg) => sg.rawgGameId === ig.rawgGameId),
          )
          .map((ig) => ig.id);
        result = await unLinkGames({
          deviceId: selectedUnlinkDevice.id,
          gameIds,
        });
      }

      if (!result.success) {
        toast.add({
          type: "error",
          description: result.message!,
        });
        setError(result.message!);
        return;
      }

      const refreshed = await getDeviceGames();
      if (refreshed.success && refreshed.data) {
        setDevices(refreshed.data);
      }
      setselectedGames([]);

      toast.add({
        type: "success",
        title: actionMode === "link" ? "Games Linked" : "Games Unlinked",
        description:
          actionMode === "link"
            ? "Selected Games have successfully linked with Selected Devices"
            : "Selected Games have successfully unlinked from Selected Device",
      });
    } catch {
      toast.add({
        type: "error",
        description: "Server Error",
      });
      setError("Server Error");
    } finally {
      setgameLinkingLoading(false);
    }
  }

  function CheckLinkStatus(
    Id: string,
    type: "deviceCard" | "gameCard",
  ): boolean {
    if (actionMode === "unlink") {
      if (type === "deviceCard") {
        const device = Devices.find((d) => d.id === Id);
        return !device || device.installedGames.length === 0;
      }
      if (type === "gameCard") {
        if (selectedDevicesIds.length !== 1) return false;
        const isLinked = Devices.some(
          (d) =>
            selectedDevicesIds.includes(d.id) &&
            d.installedGames.some((ig) => ig.rawgGameId === Id),
        );
        return !isLinked;
      }
      return false;
    }

    if (type === "gameCard") {
      if (selectedDevicesIds.length === 0) return false;
      const isLinked = Devices.some(
        (d) =>
          selectedDevicesIds.includes(d.id) &&
          d.installedGames.some((ig) => ig.rawgGameId === Id),
      );
      return isLinked;
    }

    const device = Devices.find((d) => d.id === Id);
    if (!device || selectedGames.length === 0) return false;
    const isLinked = selectedGames.some((sg) =>
      device.installedGames.some((ig) => ig.rawgGameId === sg.rawgGameId),
    );
    return isLinked;
  }

  return (
    <main className="flex flex-col mt-23 md:mt-28 px-1 md:px-25">
      <section className="mb-8 px-2 md:px-0">
        <h1 className="text-4xl md:text-6xl font-bold font-mono">
          Manage Games
        </h1>
        <p className="text-xs pl-2 md:text-lg text-gray-400/50">
          Choose Devices first, then the games they should offer
        </p>
      </section>
      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mx-2 mb-5 flex items-start justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-3 text-sm text-zinc-900 dark:border-destructive/40 dark:bg-destructive/15 dark:text-zinc-100 md:mx-0 md:px-4"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <CircleAlert
              className="mt-0.5 size-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-destructive">
                Something went wrong
              </p>
              <p className="mt-0.5 wrap-break-word text-xs text-zinc-700 dark:text-zinc-300 md:text-sm">
                {error}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-zinc-600 transition-colors hover:bg-destructive/15 hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive dark:text-zinc-300 dark:hover:text-destructive md:size-9"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="w-full h-full px-[2vw] md:px-[0.8vw] flex flex-col md:flex-row justify-between gap-5 divide-accent/10 divide-x items-start">
        <section className="w-full md:w-[25%] max-h-[60vh] md:max-h-[80vh] overflow-hidden h-full md:pr-3 flex flex-col justify-center">
          <div className="mb-5 shrink-0">
            <h2 className="text-xl md:text-3xl font-semibold">
              <b>1.</b> Devices
            </h2>
            {actionMode === "link" ? (
              <p className="text-xs md:text-sm text-gray-400/60 pl-1">
                Pick one or more. Chosen games are linked to every selected
                device.
              </p>
            ) : (
              <p className="text-xs md:text-sm text-amber-600 dark:text-amber-400 pl-1 font-medium">
                Only one device can be selected at a time when unlinking, with
                multiple games.
              </p>
            )}
          </div>
          <div className="w-full min-h-0 flex-1 md:max-h-[60vh] flex flex-col gap-2 overflow-auto scrollbar-thin scrollbar-thumb-gray-400/20 pr-2">
            {Devices.length > 0 &&
              Devices.map((d) => {
                const isDeviceSelected = selectedDevicesIds.includes(d.id);
                const isDisabled = CheckLinkStatus(d.id, "deviceCard");
                return (
                  <ShortDeviceCard
                    deviceDetails={{
                      id: d.id,
                      name: d.deviceName,
                      installedGamesCount: d.installedGames.length,
                      type: d.type.toUpperCase() as DeviceType,
                    }}
                    action={actionMode}
                    disabled={isDisabled}
                    isSelected={isDeviceSelected}
                    key={d.id}
                    onClick={(id) => {
                      if (actionMode === "unlink") {
                        setselectedGames([]);
                        setselectedDevicesIds((prev) =>
                          prev.includes(id) ? [] : [id],
                        );
                        return;
                      }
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
          <div className="@container mt-3 w-full shrink-0 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <fieldset className="w-full">
              <legend className="mb-2 px-1 text-xs font-semibold tracking-wide text-zinc-600 uppercase dark:text-zinc-400">
                Action
              </legend>
              <div className="grid grid-cols-1 gap-2 @2xs:grid-cols-2">
                <label
                  htmlFor="action-link"
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 transition-colors select-none hover:bg-stone-100 has-checked:border-accent has-checked:bg-accent/15 has-checked:ring-1 has-checked:ring-accent/40 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <input
                    id="action-link"
                    type="radio"
                    name="manage-games-action"
                    value="link"
                    checked={actionMode === "link"}
                    onChange={() => handleActionModeChange("link")}
                    className="size-4 shrink-0 accent-amber-600 focus-visible:outline-none dark:accent-accent"
                  />
                  <span>Link games</span>
                </label>
                <label
                  htmlFor="action-unlink"
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 transition-colors select-none hover:bg-stone-100 has-checked:border-destructive has-checked:bg-destructive/10 has-checked:ring-1 has-checked:ring-destructive/35 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-destructive dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <input
                    id="action-unlink"
                    type="radio"
                    name="manage-games-action"
                    value="unlink"
                    checked={actionMode === "unlink"}
                    onChange={() => handleActionModeChange("unlink")}
                    className="size-4 shrink-0 accent-destructive focus-visible:outline-none"
                  />
                  <span>Unlink games</span>
                </label>
              </div>
            </fieldset>
          </div>
        </section>
        <section className="flex-1 min-w-0">
          <div className="border-b border-gray-500 max-w-[95%] ml-[1%] mb-0.5 flex flex-col md:flex-row md:justify-between md:pr-[2%]">
            <h1 className="text-xl md:text-3xl font-semibold mb-5">
              <b>2.</b> Browse Games
            </h1>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              disabled={selectedDevicesIds.length === 0}
              placeholder="Search Games..."
              className="h-11 disabled:border-gray-500 disabled:cursor-not-allowed w-full md:w-130 px-5 border border-black/60 dark:border-white/60 focus:border-accent rounded-lg"
            />
          </div>
          <div className="w-full md:mx-auto grid grid-cols-2 md:grid-cols-3 place-items-center gap-y-3 gap-x-1.5 md:gap-x-4 max-h-[60vh] md:max-h-[80vh] py-2 overflow-y-auto md:pr-5">
            {selectedDevicesIds.length === 0 ? (
              <section className="col-span-full w-full h-[calc(60vh-1rem)] md:h-[calc(80vh-1rem)] flex items-center justify-center rounded-xl border border-dashed border-border bg-foreground/5 p-6 text-center">
                <p className="font-sans text-sm md:text-base font-medium text-muted-foreground">
                  {actionMode === "link"
                    ? "Please select at least one device to add games."
                    : "Please select a device to unlink games."}
                </p>
              </section>
            ) : gamesLoading ? (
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
                const isDisabled = g.gameApiId
                  ? CheckLinkStatus(g.gameApiId, "gameCard")
                  : false;
                const isChecked = g.gameApiId
                  ? selectedGames.some((sg) => sg.rawgGameId === g.gameApiId)
                  : false;
                return (
                  <GameCard
                    game={g}
                    key={g.id}
                    checked={isChecked}
                    onCheck={handleGameChecked}
                    disabled={isDisabled}
                    action={actionMode}
                  />
                );
              })
            )}
          </div>
        </section>
      </div>
      {/* Bottom floating bar */}
      <div className="sticky my-2 backdrop-blur-sm dark:backdrop-blur-xs z-100 bottom-0 bg-foreground/80 dark:bg-taupe-800/80 md:min-h-20 rounded-xl flex flex-wrap md:flex-nowrap justify-between items-center gap-2 md:gap-0 overflow-hidden px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:px-20 md:py-0">
        <div className="border-b text-background dark:text-foreground border-gray-500 flex justify-between gap-2 mx-0 mt-0 md:mx-2 md:mt-2 pb-1.5 px-1 w-full md:w-[20%] items-center">
          <p className="text-xs md:text-sm flex-1">
            <span>{selectedDevicesIds.length}</span> Devices • &nbsp;
            <span>{selectedGames.length}</span> Games Selected
          </p>
          {selectedDevicesIds.length > 0 && (
            <button
              className="hover:text-destructive focus:text-destructive font-medium text-xs md:text-base py-1 px-1.5 md:p-0 shrink-0"
              onClick={() => {
                setselectedDevicesIds([]);
                setselectedGames([]);
                setError(null);
              }}
            >
              Clear All
            </button>
          )}
        </div>
        <div className="flex items-center justify-between sm:justify-center gap-2 md:gap-3 my-0 md:my-3 w-full sm:w-auto">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={!hasPrevious}
            className="disabled:text-gray-500 disabled:dark:text-gray-500 focus:bg-accent/8 hover:text-accent-foreground hover:border-accent/35 hover:bg-accent transition-colors duration-200 ease-out px-2 py-1.5 text-sm md:text-base text-background dark:text-foreground border border-background/80 dark:border-foreground/80 bg-foreground/8 font-mono rounded-lg flex items-center"
          >
            <ChevronsLeft className="size-4 md:size-6" />
            <span>{"Prev"}</span>
          </button>
          <p className="align-middle text-center font-sans mx-1 md:mx-2 text-xs md:text-base text-amber-500 dark:text-amber-700 font-bold whitespace-nowrap">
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
            disabled={!hasNext}
            onClick={() =>
              setPage((prev) => Math.min(prev + 1, totalPagesCount ?? 1))
            }
            className="disabled:text-gray-500 disabled:dark:text-gray-500 focus:bg-accent/8 hover:text-accent-foreground hover:border-accent/35 hover:bg-accent transition-colors duration-200 ease-out px-2 py-1.5 text-sm md:text-base text-background dark:text-foreground border border-background/80 dark:border-foreground/80 bg-foreground/8 font-mono rounded-lg flex items-center"
          >
            <span>Next</span>
            <ChevronsRight className="size-4 md:size-6" />
          </button>
        </div>
        <button
          disabled={
            gameLinkingLoading ||
            selectedDevicesIds.length === 0 ||
            selectedGames.length === 0 ||
            (actionMode === "unlink" && !areSelectedGamesLinkedForUnlink)
          }
          onClick={handleSubmit}
          className={`text-accent-foreground disabled:bg-amber-300/50 disabled:cursor-not-allowed font-semibold text-[16px] font-mono bg-accent/90 rounded-2xl ${actionMode === "unlink" && "min-w-[10em]"} h-11 py-1 sm:h-[3em] w-full sm:w-[8em] px-3  hover:bg-accent border border-accent/90 hover:dark:border-amber-100 hover:border-amber-950`}
        >
          {actionMode === "link" ? "Link Games" : "Unlink Games"}
        </button>
      </div>
    </main>
  );
};

export default ManageGamesClient;
