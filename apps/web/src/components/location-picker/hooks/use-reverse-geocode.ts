import { useQuery } from "@tanstack/react-query";
import type { Coordinates, LocationResult } from "../types";

async function reverseGeocode(coords: Coordinates): Promise<LocationResult> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}`,
    {
      headers: {
        Accept: "application/json",
        "User-Agent": "ithvir",
      },
    },
  );

  if (!res.ok) {
    throw new Error("Reverse geocode failed");
  }

  const json = await res.json();

  return {
    coordinates: coords,
    city: json.address?.city || json.address?.town || json.address?.village,
    state: json.address?.state,
    name: json.display_name,
    country: json.address?.country,
    postcode: json.address?.postcode,
  };
}

export function useReverseGeocode(coords: Coordinates | null) {
  return useQuery({
    queryKey: ["reverse-geocode", coords?.lat, coords?.lng],
    queryFn: () => reverseGeocode(coords!),
    enabled: !!coords,
    staleTime: 1000 * 60 * 60 * 24, // 24h cache (coordinates don’t change)
    gcTime: 1000 * 60 * 60 * 24 * 7, // keep for 7 days
    retry: 1,
  });
}
