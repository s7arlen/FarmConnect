import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface FarmClusterLocation {
  name: string;
  shortName: string;
  distance: string;
  latitude: number;
  longitude: number;
}

export const FARM_CLUSTER_LOCATIONS: FarmClusterLocation[] = [
  { name: "Bantwal, Dakshina Kannada", shortName: "Bantwal", distance: "2 km", latitude: 12.8914, longitude: 75.0352 },
  { name: "Moodbidri, Dakshina Kannada", shortName: "Moodbidri", distance: "12 km", latitude: 13.0686, longitude: 74.9965 },
  { name: "Mangalore Rural", shortName: "Mangalore", distance: "18 km", latitude: 12.9141, longitude: 74.8560 },
  { name: "Puttur, Dakshina Kannada", shortName: "Puttur", distance: "25 km", latitude: 12.7599, longitude: 75.2036 },
  { name: "Belthangady, Dakshina Kannada", shortName: "Belthangady", distance: "32 km", latitude: 12.9896, longitude: 75.2721 },
];

interface LocationState {
  selectedLocation: FarmClusterLocation;
  setLocation: (loc: FarmClusterLocation) => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      selectedLocation: FARM_CLUSTER_LOCATIONS[0],
      setLocation: (selectedLocation) => set({ selectedLocation }),
    }),
    {
      name: "farmconnect-location",
    }
  )
);
