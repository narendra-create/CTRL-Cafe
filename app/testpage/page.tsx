"use client";
import React, { useState } from "react";
import DeviceCard from "@/app/custom-components/cards/deviceCard";
import GameCard from "@/app/custom-components/cards/gameCard";
import { mockupDevices } from "@/app/mockdata/deviceData";
import type { deviceCardType } from "@/types/deviceTypes";
import type { gameCardProps } from "@/types/gameTypes";

// const deviceImageByType: Record<string, string> = {
//   console: "/console-cutout.webp",
//   pc: "/pc-cutout.webp",
//   arcade: "/arcade-cutout.webp",
//   vr: "/vr-cutout.webp",
// };

// const mockDeviceCards: deviceCardType[] = mockupDevices.map((device, index) => ({
//   id: device.id,
//   name: device.deviceName,
//   imageUrl: deviceImageByType[device.type] ?? "/new-device-cutout.webp",
//   isNewDevice: index % 4 === 0,
//   units: (index % 4) + 1,
// }));

// const mockGameCards: gameCardProps[] = [
//   {
//     id: "game-001",
//     name: "GTA V",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Action", "Open World"],
//     rating: 4.8,
//     releaseYear: 2013,
//     parentPlatforms: ["PlayStation", "PC", "Xbox"],
//     platforms: ["PS5", "PS4", "PC", "Xbox Series X"],
//   },
//   {
//     id: "game-002",
//     name: "EA Sports FC 25",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Sports", "Multiplayer"],
//     rating: 4.4,
//     releaseYear: 2024,
//     parentPlatforms: ["PlayStation", "Xbox", "PC"],
//     platforms: ["PS5", "Xbox Series X", "PC"],
//   },
//   {
//     id: "game-003",
//     name: "Tekken 8",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Fighting", "Arcade"],
//     rating: 4.7,
//     releaseYear: 2024,
//     parentPlatforms: ["PlayStation", "PC", "Xbox"],
//     platforms: ["PS5", "PC", "Xbox Series X"],
//   },
//   {
//     id: "game-004",
//     name: "Valorant",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["FPS", "Tactical"],
//     rating: 4.6,
//     releaseYear: 2020,
//     parentPlatforms: ["PC", "PlayStation", "Xbox"],
//     platforms: ["PC", "PS5", "Xbox Series X"],
//   },
//   {
//     id: "game-005",
//     name: "Forza Horizon 5",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Racing", "Open World"],
//     rating: 4.9,
//     releaseYear: 2021,
//     parentPlatforms: ["Xbox", "PC"],
//     platforms: ["Xbox Series X", "Xbox Series S", "PC"],
//   },
//   {
//     id: "game-006",
//     name: "Marvel's Spider-Man 2",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Action", "Adventure"],
//     rating: 4.9,
//     releaseYear: 2023,
//     parentPlatforms: ["PlayStation"],
//     platforms: ["PS5"],
//   },
//   {
//     id: "game-007",
//     name: "Counter-Strike 2",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["FPS", "Competitive"],
//     rating: 4.5,
//     releaseYear: 2023,
//     parentPlatforms: ["PC"],
//     platforms: ["PC"],
//   },
//   {
//     id: "game-008",
//     name: "Mortal Kombat 1",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Fighting", "Action"],
//     rating: 4.3,
//     releaseYear: 2023,
//     parentPlatforms: ["PlayStation", "Xbox", "PC"],
//     platforms: ["PS5", "Xbox Series X", "PC"],
//   },
//   {
//     id: "game-009",
//     name: "Beat Saber",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["VR", "Rhythm"],
//     rating: 4.8,
//     releaseYear: 2019,
//     parentPlatforms: ["VR", "PC"],
//     platforms: ["Meta Quest 3", "PS VR2", "PC VR"],
//   },
//   {
//     id: "game-010",
//     name: "Red Dead Redemption 2",
//     imageUrl: "/game-card-placeholder.webp",
//     genre: ["Action", "Adventure"],
//     rating: 4.9,
//     releaseYear: 2018,
//     parentPlatforms: ["PlayStation", "Xbox", "PC"],
//     platforms: ["PS4", "PS5", "Xbox Series X", "PC"],
//   },
// ];

const TestPage = () => {
  // const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);
  // const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);

  // const handleDeviceClick = (isSelected: boolean, id: string) => {
  //   setSelectedDeviceIds((prev) =>
  //     isSelected ? [...prev, id] : prev.filter((item) => item !== id),
  //   );
  // };

  // const handleGameCheck = (id: string, checked?: boolean) => {
  //   setSelectedGameIds((prev) =>
  //     checked ? [...prev, id] : prev.filter((item) => item !== id),
  //   );
  // };

  return (
    <main className="min-h-screen w-full bg-zinc-50 px-4 py-12 pt-24 dark:bg-zinc-950 md:px-8 2xl:px-16">
      {/* <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-2">
          <h1 className="font-heading text-2xl font-bold text-zinc-900 dark:text-zinc-100 md:text-3xl 2xl:text-4xl">
            Device Cards Preview ({mockDeviceCards.length})
          </h1>
          <p className="font-sans text-sm text-zinc-500 dark:text-zinc-400">
            Selected devices:{" "}
            {selectedDeviceIds.length > 0 ? selectedDeviceIds.join(", ") : "None"}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-6">
          {mockDeviceCards.map((device) => (
            <DeviceCard
              key={device.id}
              deviceDetails={device}
              onClick={handleDeviceClick}
            />
          ))}
        </div>
      </div> */}

      {/* <div className="mx-auto mt-16 max-w-7xl">
        <div className="mb-8 flex flex-col gap-2">
          <h2 className="font-heading text-2xl font-bold text-zinc-900 dark:text-zinc-100 md:text-3xl 2xl:text-4xl">
            Game Cards Preview ({mockGameCards.length})
          </h2>
          <p className="font-sans text-sm text-zinc-500 dark:text-zinc-400">
            Selected games:{" "}
            {selectedGameIds.length > 0 ? selectedGameIds.join(", ") : "None"}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-6">
          {mockGameCards.map((game) => (
            <GameCard
              key={game.id}
              {...game}
              onCheck={handleGameCheck}
            />
          ))}
        </div>
      </div> */}
      <div>hello</div>
    </main>
  );
};

export default TestPage;
