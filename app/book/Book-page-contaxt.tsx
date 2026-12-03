"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { getIndiaDateKey } from "@/lib/utils/tools";
import type { DeviceType } from "@/types/bookingTypes";
import { devices, foodItems } from "@/src/db/schema";
import { DeviceWithStations } from "@/types/deviceTypes";

type FoodItemType = typeof foodItems.$inferSelect;
type cartItemType = FoodItemType & { quantity: number };

export type SelectedDeviceArrayType = {
  id: string;
  stationId: string;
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
  selectedFoods: cartItemType[];
  setSelectedFoods: Dispatch<SetStateAction<cartItemType[]>>;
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
  deviceFetchError: string | null
};
const BookingContext = createContext<BookingContextType | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [selectedArena, setSelectedArena] = useState<DeviceType>("CONSOLE");
  const [selectedDevices, setSelectedDevices] = useState<
    SelectedDeviceArrayType[]
  >([]);

  const [deviceList, setDeviceList] = useState<DeviceWithStations[]>([]);
  const [isLoadingDevices, setIsLoadingDevices] = useState(false);
  const [deviceFetchError, setDeviceFetchError] = useState<string | null>(null);
  const [selectedFoods, setSelectedFoods] = useState<cartItemType[]>([]);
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

  function clearRedeemCode() {
    setRedeemCode("");
    setIsRedeemLocked(false);
    setRedeemError(null);
  }

  useEffect(() => {
    const storedDevicesIds = localStorage.getItem(storedDevicesKey);
    const foundDevices = devices
  }, []);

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
          stationId: station.id,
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
  };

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
        setIsLoadingDevices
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
