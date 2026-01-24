import { useEffect, useState } from "react";
import type { Coordinates, LocationResult } from "../types";

export function useReverseGeocode(coords: Coordinates | null) {
  const [location, setLocation] = useState<LocationResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!coords) return;

    const controller = new AbortController();

    async function run() {
      setLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords?.lat}&lon=${coords?.lng}`,
          {
            signal: controller.signal,
            headers: {
              Accept: "application/json",
              "User-Agent":
                "Ithvir saying: Thank you so much, Inch Allah i will donate to this project",
            },
          },
        );

        const json = await res.json();

        setLocation({
          coordinates: coords!,
          city:
            json.address?.city || json.address?.town || json.address?.village,
          state: json.address?.state,
          country: json.address?.country,
          displayName: json.display_name,
        });
      } catch {
        /* ignore abort */
      } finally {
        setLoading(false);
      }
    }

    run();
    return () => controller.abort();
  }, [coords]);

  return { location, loading };
}
