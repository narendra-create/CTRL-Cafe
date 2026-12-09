"use client";
import React, { useState } from "react";
import type { gameCardProps } from "@/types/gameTypes";
import { Checkbox } from "@/components/ui/checkbox";
import { Star } from "lucide-react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import type { SelectedGamesStateType } from "@/app/(protected)/admin/manage/games/page";

interface GameCardComponentProps extends Partial<gameCardProps> {
  game: gameCardProps;
  checked?: boolean;
  onCheck?: (gameDetails: SelectedGamesStateType, checked?: boolean) => void;
}

const GameCard = (props: GameCardComponentProps) => {
  const [flipped, setflipped] = useState(false);
  const [internalChecked, setInternalChecked] = useState(false);

  const game = props.game;
  const isChecked =
    props.checked !== undefined ? props.checked : internalChecked;
  const cardId = game.id;

  const handleCardClick = () => {
    const nextChecked = !isChecked;
    if (props.checked === undefined) {
      setInternalChecked(nextChecked);
    }
    const payload: SelectedGamesStateType = {
      rawgGameId: game.gameApiId,
      gameGenre: game.genre,
      gameName: game.name,
      imageUrl: game.imageUrl,
      releaseYear: Number(game.releaseYear),
    };
    props.onCheck?.(payload, nextChecked);
  };

  const displayedParentPlatforms = game.parentPlatforms?.slice(0, 3) ?? [];
  const hasMoreParentPlatforms = (game.parentPlatforms?.length ?? 0) > 3;

  return (
    <motion.section
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.96 }}
      transition={{
        type: "spring",
        stiffness: 500,
        damping: 20,
      }}
      onClick={handleCardClick}
      className="relative shadow-[0_3px_10px_rgb(0,0,0,0.2)] dark:shadow-[0_3px_10px_rgba(255,255,255,0.2)] w-42 h-80 md:w-90 md:h-145 rounded-xl overflow-hidden flex flex-col items-center justify-between p-3 md:p-4 text-white select-none"
    >
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          alt="Poster"
          src={game?.imageUrl ?? "/game-card-placeholder.webp"}
          fill
          sizes="(max-width: 767px) 168px, 360px"
          className="object-cover md:blur-xs"
        />
        {/* Black overlay */}
        <div className="absolute inset-0 bg-black/60 z-10 pointer-events-none" />
      </div>

      <Checkbox
        checked={isChecked}
        className="
        absolute md:w-7 md:h-7 right-3 top-3 z-40 pointer-events-none data-checked:bg-yellow-500
         data-checked:text-black  [&_svg]:size-8
          [&_svg]:stroke-5"
      />

      {/* Top content section */}
      <div className="relative z-30 flex min-h-0 w-full flex-1 flex-col items-center justify-center pt-5 md:pt-8">
        <h3 className="font-heading w-full tracking-wide text-base leading-snug md:text-3xl md:leading-tight line-clamp-2 md:line-clamp-3 font-medium text-center wrap-break-word">
          {game.name}
        </h3>
        <AnimatePresence mode="wait" initial={false}>
          {!flipped ? (
            <motion.div
              key="game-details"
              initial={{ opacity: 0, scale: 0.9, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: -5 }}
              transition={{
                duration: 0.2,
                ease: "easeInOut",
              }}
              className="flex w-full flex-col items-center justify-center"
            >
              {/* Genre Pills */}
              <div className="mt-1.5 md:mt-2 flex max-w-full flex-wrap items-center justify-center gap-1.5 md:gap-2.5 text-center lowercase text-white/70">
                {game?.genre?.map((g) => (
                  <span
                    key={g}
                    className="rounded-2xl border border-white/40 bg-black/5 px-2 py-0.5 text-[10px] md:text-[17px]"
                  >
                    {g}
                  </span>
                ))}
              </div>

              {/* Rating and release year */}
              <div className="mt-3 md:mt-5 flex items-center justify-center gap-2.5 md:gap-5">
                <div className="flex items-center justify-center gap-1">
                  <Star
                    size={20}
                    fill="#FFDF20"
                    className="hidden text-yellow-400 md:block"
                  />
                  <Star
                    size={14}
                    fill="#FFDF20"
                    className="text-yellow-400 md:hidden"
                  />
                  <h4 className="text-[15px] md:text-lg">{game.rating}</h4>
                </div>

                <span className="text-xl font-bold text-white/50">|</span>

                <span className="font-sans text-[16px] font-medium tracking-wider text-white/80 md:text-lg">
                  {game.releaseYear}
                </span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="platform-details"
              initial={{ opacity: 0, scale: 0.88, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{
                type: "spring",
                stiffness: 350,
                damping: 25,
              }}
              className="mt-3 md:mt-5 flex max-h-36 flex-wrap items-center justify-center gap-2 overflow-y-auto md:max-h-80 md:gap-2.5"
            >
              {game.platforms?.map((platform) => (
                <span
                  key={platform}
                  className="w-fit hover:bg-white/10 transition-colors ease-out duration-200 rounded-xl border border-white/5 bg-white/30 px-2 py-1.5 text-center font-heading text-xs font-semibold text-white md:text-lg"
                >
                  {platform}
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom section */}
      <div className="relative z-30 flex w-full shrink-0 flex-col items-center gap-2 pt-2 pb-1 md:gap-4 md:pt-3 md:pb-2">
        <AnimatePresence initial={false}>
          {!flipped && (
            <motion.div
              key="parent-platforms"
              exit={{
                opacity: 0,
                scale: 0.85,
                y: 6,
                transition: {
                  duration: 0.18,
                  ease: "easeIn",
                },
              }}
              className="flex w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 md:gap-x-3 md:gap-y-1"
            >
              {displayedParentPlatforms.map((platform, index) => (
                <span
                  key={platform}
                  className="inline-flex items-center font-heading text-[11px] font-medium text-white/60 md:text-sm"
                >
                  {index > 0 && (
                    <>
                      <span className="mr-3 hidden md:inline">|</span>
                      <span className="mr-1.5 md:hidden">•</span>
                    </>
                  )}
                  {platform}
                  {index === displayedParentPlatforms.length - 1 &&
                    hasMoreParentPlatforms &&
                    "..."}
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        {flipped ? (
          <button
            onPointerDownCapture={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setflipped(false);
            }}
            className="text-white/80 uppercase text-[11px] md:text-sm font-semibold font-heading underline underline-offset-8 cursor-pointer"
          >
            See Details
          </button>
        ) : (
          <button
            onPointerDownCapture={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setflipped(true);
            }}
            className="text-white/80 uppercase text-[11px] md:text-sm font-semibold font-heading underline underline-offset-8 cursor-pointer"
          >
            All Platforms
          </button>
        )}
      </div>
    </motion.section>
  );
};

export default GameCard;
