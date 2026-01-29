import { useQuery } from "@tanstack/react-query";
import type { Coordinates } from "../types";

export type SearchResult = {
  id: string;
  name: string;
  coordinates: Coordinates;
};

async function forwardGeocode(query: string): Promise<SearchResult[]> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?` +
      new URLSearchParams({
        format: "json",
        q: query,
        limit: "5",
        countrycodes: "dz", // 🇩🇿 Algeria only
      }),
    {
      headers: {
        Accept: "application/json",
        "User-Agent": "ithvir",
        "Accept-Language": "fr,ar,en",
      },
    },
  );

  if (!res.ok) throw new Error("Search failed");

  const json = await res.json();

  console.log("searchResults", json);

  return json.map((item: any) => ({
    id: item.place_id,
    name: item.display_name,
    coordinates: {
      lat: Number(item.lat),
      lng: Number(item.lon),
    },
  }));
}

export function useForwardGeocode(query: string) {
  return useQuery({
    queryKey: ["forward-geocode", query],
    queryFn: () => forwardGeocode(query),
    enabled: query.length >= 3,
    staleTime: 1000 * 60 * 60 * 24,
    gcTime: 1000 * 60 * 60 * 24 * 7,
  });
}
