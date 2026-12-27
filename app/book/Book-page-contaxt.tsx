"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { getIndiaDateKey, toIndiaDateTime } from "@/lib/utils/tools";
import type { DeviceType } from "@/types/bookingTypes";
import { devices, foodItems } from "@/src/db/schema";
import { DeviceWithStations } from "@/types/deviceTypes";
import { getFoodItems } from "@/lib/controllers/foodController";
import { getDevices } from "@/lib/controllers/deviceController";
import { usePathname } from "next/navigation";
import { useSeatRealtime } from "@/lib/utils/useRealtime";
import { toast } from "@/components/ui/toast";

type FoodItemType = typeof foodItems.$inferSelect;
type SelectedFoodItemsType = FoodItemType & { quantity: number };

export type SelectedDeviceArrayType = {
  id: string;
  stationLabel?: string;
  deviceId: string;
  deviceName: string;
  hourlyRate: string;
  maxPlayers: number;
  players: number;
  units?: number | string;
};

type DateandTimeObject = {
  startTime: string;
  endTime: string;
  date: string;
};

type StoredIntoLocalStorageStationsType = {
  id: string;
  deviceId: string;
  players: number;
};
type StoredIntoLocalStorageFoodItemsType = {
  id: string;
  qty: number;
};

export const storedDevicesKey = "CTRL_CAFE_Selected_devices";
export const storedFoodItemsKey = "CTRL_CAFE_Selected_FoodItems";
export const storedDateAndTimeKey = "CTRL_CAFE_Selected_Date_And_Time";

type BookingContextType = {
  selectedArena: DeviceType;
  setSelectedArena: Dispatch<SetStateAction<DeviceType>>;
  selectedDevices: SelectedDeviceArrayType[];
  toggleDevice: (
    station: { id: string; frontendLabel?: string },
    device: typeof devices.$inferSelect,
  ) => void;
  updateDevicePlayers: (id: string, delta: number) => void;
  date: string;
  setDate: Dispatch<SetStateAction<string>>;
  startTime: string;
  setStartTime: Dispatch<SetStateAction<string>>;
  endTime: string;
  setEndTime: Dispatch<SetStateAction<string>>;
  selectedFoods: SelectedFoodItemsType[];
  setSelectedFoods: Dispatch<SetStateAction<SelectedFoodItemsType[]>>;
  setSelectedDevices: Dispatch<SetStateAction<SelectedDeviceArrayType[]>>;
  setFoodQuantity: (foodId: string, quantity: number) => void;
  addFood: (food: FoodItemType, quantity?: number) => void;
  setRazorpayOrderId: Dispatch<SetStateAction<string | null>>;
  razorpayOrderId: string | null;
  redeemCode: string;
  setRedeemCode: Dispatch<SetStateAction<string>>;
  isRedeemLocked: boolean;
  setIsRedeemLocked: Dispatch<SetStateAction<boolean>>;
  redeemError: string | null;
  setRedeemError: Dispatch<SetStateAction<string | null>>;
  clearRedeemCode: () => void;
  redeemPoints: string | number | null;
  setRedeemPoints: Dispatch<SetStateAction<string | number | null>>;
  setDeviceList: Dispatch<SetStateAction<DeviceWithStations[]>>;
  deviceList: DeviceWithStations[];
  setIsLoadingDevices: Dispatch<SetStateAction<boolean>>;
  isLoadingDevices: boolean;
  setDeviceFetchError: Dispatch<SetStateAction<string | null>>;
  deviceFetchError: string | null;
  setFoodItems: Dispatch<SetStateAction<FoodItemType[]>>;
  FoodItems: FoodItemType[];
  FoodItemsLoading: boolean;
  setActiveBookingId: Dispatch<SetStateAction<string | null>>;
  activeBookingId: string | null;
  syncDeviceAvailability: (nextDevices: DeviceWithStations[]) => void;
};
const BookingContext = createContext<BookingContextType | null>(null);

export function BookingProvider({
  children,
  initialActiveBookingId,
}: {
  children: ReactNode;
  initialActiveBookingId: string | null;
}) {
  const [selectedArena, setSelectedArena] = useState<DeviceType>("CONSOLE");
  const [selectedDevices, setSelectedDevices] = useState<
    SelectedDeviceArrayType[]
  >([]);
  const selectedDevicesRef = useRef(selectedDevices);
  useEffect(() => {
    selectedDevicesRef.current = selectedDevices;
  }, [selectedDevices]);

  const [deviceList, setDeviceList] = useState<DeviceWithStations[]>([]);
  const [FoodItems, setFoodItems] = useState<FoodItemType[]>([]);
  const [isLoadingDevices, setIsLoadingDevices] = useState(true);
  const [deviceFetchError, setDeviceFetchError] = useState<string | null>(null);
  const [selectedFoods, setSelectedFoods] = useState<SelectedFoodItemsType[]>(
    [],
  );
  const [razorpayOrderId, setRazorpayOrderId] = useState<string | null>(null);
  const [redeemCode, setRedeemCode] = useState("");
  const [isRedeemLocked, setIsRedeemLocked] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemPoints, setRedeemPoints] = useState<string | number | null>(
    null,
  );

  const [date, setDate] = useState(() => getIndiaDateKey());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("20:00");
  //Getting localstorage values and syncing them with app
  const [timeRestored, setTimeRestored] = useState(false);
  const [devicesRestored, setDevicesRestored] = useState(false);
  const [foodsRestored, setFoodsRestored] = useState(false);
  const [FoodItemsLoading, setFoodItemsLoading] = useState(false);

  const [activeBookingId, setActiveBookingId] = useState<string | null>(
    initialActiveBookingId,
  );

  const pathname = usePathname();
  const isSeatPickerPage =
    !pathname.startsWith("/book/snacks") &&
    !pathname.startsWith("/book/review");

  function syncDeviceAvailability(nextDevices: DeviceWithStations[]) {
    setDeviceList(nextDevices);

    const unavailableIds = new Set(
      nextDevices.flatMap((d) =>
        d.game_stations
          .filter((s) => s.isBooked || !s.isActive)
          .map((s) => s.id),
      ),
    );
    const removed = selectedDevicesRef.current.filter((item) =>
      unavailableIds.has(item.id),
    );

    if (removed.length > 0) {
      setSelectedDevices((prev) => {
        return prev.filter((item) => !unavailableIds.has(item.id));
      });
      toast.add({
        type: "warning",
        title: "Seat no longer available",
        description: `${removed.map((r) => r.stationLabel || r.deviceName).join(", ")} was removed because it's booked or unavailable for this time.`,
      });
    }
  }

  useSeatRealtime({
    enabled: isSeatPickerPage,
    date,
    endTime,
    startTime,
    onRefreshNeeded: async (startIso, endIso) => {
      const res = await getDevices({
        startTime: startIso,
        endTime: endIso,
      });
      if (!res.success || !res.data) return;

      syncDeviceAvailability(res.data);
    },
  });

  // time: no dependency, restoring on mount
  useEffect(() => {
    const saved = readStorage<DateandTimeObject | null>(
      storedDateAndTimeKey,
      null,
    );
    if (saved && saved.date >= getIndiaDateKey()) {
      setDate(saved.date);
      setStartTime(saved.startTime);
      setEndTime(saved.endTime);
    }
    setTimeRestored(true);
  }, []);

  const hasFetchedInitialRef = useRef(false);

  useEffect(() => {
    if (!timeRestored || hasFetchedInitialRef.current) return;
    hasFetchedInitialRef.current = true;

    (async () => {
      try {
        const { data: DeviceList = [] } = await getDevices({
          startTime: toIndiaDateTime(date, startTime),
          endTime: toIndiaDateTime(date, endTime),
        });
        setDeviceList(DeviceList);
      } catch (err) {
        console.error("while fetching devices", err);
      } finally {
        setIsLoadingDevices(false);
      }
    })();
  }, [timeRestored, date, startTime, endTime]);

  useEffect(() => {
    (async () => {
      try {
        setFoodItems(await getFoodItems());
      } catch (err) {
        console.error(err);
      } finally {
        setFoodItemsLoading(false);
      }
    })();
  }, []);

  function clearRedeemCode() {
    setRedeemCode("");
    setIsRedeemLocked(false);
    setRedeemError(null);
  }

  //Restoring when devices arrive
  useEffect(() => {
    if (devicesRestored || deviceList.length === 0) return;
    setSelectedDevices(RestoreDevices(deviceList));
    setDevicesRestored(true);
  }, [deviceList, devicesRestored]);

  useEffect(() => {
    if (foodsRestored || FoodItems.length === 0) return;
    setSelectedFoods(RestoreFoodItems(FoodItems));
    setFoodsRestored(true);
  }, [FoodItems, foodsRestored]);

  //For saving items in localstorage
  useEffect(() => {
    if (!devicesRestored) return;
    const payload: StoredIntoLocalStorageStationsType[] = selectedDevices.map(
      (d) => ({ id: d.id, deviceId: d.deviceId, players: d.players }),
    );
    writeStorage(storedDevicesKey, payload);
  }, [selectedDevices, devicesRestored]);

  useEffect(() => {
    if (!foodsRestored) return;
    const payload: StoredIntoLocalStorageFoodItemsType[] = selectedFoods.map(
      (f) => ({ id: f.id, qty: f.quantity }),
    );
    writeStorage(storedFoodItemsKey, payload);
  }, [selectedFoods, foodsRestored]);

  useEffect(() => {
    if (!timeRestored) return;
    const payload: DateandTimeObject = { date, startTime, endTime };
    writeStorage(storedDateAndTimeKey, payload);
  }, [date, timeRestored, startTime, endTime]);

  function readStorage<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error("writeStorage error: ", err);
    }
  }

  function RestoreFoodItems(list: FoodItemType[]) {
    const stored = readStorage<StoredIntoLocalStorageFoodItemsType[]>(
      storedFoodItemsKey,
      [],
    );
    if (!Array.isArray(stored)) return [];
    const rebuilt = stored.flatMap<SelectedFoodItemsType>((storedFood) => {
      const food = list.find((fi) => fi.id === storedFood.id);
      if (!food || !food.isAvailable) {
        return [];
      }

      return [{ ...food, quantity: Math.max(1, Number(storedFood.qty) || 1) }];
    });

    return rebuilt;
  }

  function RestoreDevices(list: DeviceWithStations[]) {
    const stored = readStorage<StoredIntoLocalStorageStationsType[]>(
      storedDevicesKey,
      [],
    );
    if (!Array.isArray(stored)) return [];
    const rebuilt = stored.flatMap<SelectedDeviceArrayType>((s) => {
      const device = list.find((d) => d.id === s.deviceId);
      const station = device?.game_stations.find((st) => st.id === s.id);
      if (!device || !station || station.isBooked || !station.isActive)
        return []; // deleted from DB, skip

      return [
        {
          id: station.id,
          stationLabel: station.frontendLabel ?? "",
          deviceId: device.id,
          deviceName: device.deviceName,
          hourlyRate: device.hourlyRate,
          maxPlayers: device.maxPlayers,
          players: Math.min(device.maxPlayers, Math.max(1, s.players)),
          units: 1,
        },
      ];
    });

    return rebuilt;
  }

  function addFood(food: FoodItemType, quantity = 1) {
    setSelectedFoods((currentfoods) => {
      if (currentfoods?.some((cfood) => cfood.id === food.id)) {
        return currentfoods;
      }

      return [...currentfoods, { ...food, quantity }];
    });
  }

  function setFoodQuantity(id: string, quantity: number) {
    setSelectedFoods((currentfoods) => {
      if (quantity <= 0) {
        return currentfoods.filter((item) => item.id !== id);
      }

      return currentfoods.map((item) => {
        return item.id === id ? { ...item, quantity } : item;
      });
    });
  }

  function toggleDevice(
    station: { id: string; frontendLabel?: string },
    device: typeof devices.$inferSelect,
  ) {
    setSelectedDevices((prev) => {
      const exists = prev.some((d) => d.id === station.id);
      if (exists) {
        return prev.filter((d) => d.id !== station.id);
      }
      return [
        ...prev,
        {
          id: station.id,
          stationLabel: station.frontendLabel ?? "",
          deviceId: device.id,
          deviceName: device.deviceName,
          hourlyRate: device.hourlyRate,
          maxPlayers: device.maxPlayers,
          players: 1,
          units: 1,
        },
      ];
    });
  }

  function updateDevicePlayers(id: string, delta: number) {
    setSelectedDevices((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const nextCount = Math.min(
          d.maxPlayers,
          Math.max(1, d.players + delta),
        );
        return { ...d, players: nextCount };
      }),
    );
  }

  return (
    <BookingContext.Provider
      value={{
        selectedArena,
        setSelectedArena,
        selectedDevices,
        toggleDevice,
        updateDevicePlayers,
        setSelectedDevices,
        date,
        setDate,
        startTime,
        setStartTime,
        endTime,
        setEndTime,
        selectedFoods,
        setSelectedFoods,
        setFoodQuantity,
        addFood,
        setRazorpayOrderId,
        razorpayOrderId,
        redeemCode,
        setRedeemCode,
        isRedeemLocked,
        setIsRedeemLocked,
        redeemError,
        setRedeemError,
        clearRedeemCode,
        redeemPoints,
        setRedeemPoints,
        deviceList,
        setDeviceList,
        deviceFetchError,
        isLoadingDevices,
        setDeviceFetchError,
        setIsLoadingDevices,
        FoodItems,
        setFoodItems,
        FoodItemsLoading,
        activeBookingId,
        setActiveBookingId,
        syncDeviceAvailability,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);

  if (!context) {
    throw new Error("useBooking must be used within BookingProvider");
  }

  return context;
}
