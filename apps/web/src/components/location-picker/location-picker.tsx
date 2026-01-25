import { useState, useEffect } from "react";
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@/components/ui/map";
import { MapPin } from "lucide-react";
import type { Coordinates, LocationResult } from "./types";
import { useReverseGeocode } from "./hooks/use-reverse-geocode";

type Props = {
  initialValue?: Coordinates;
  onChange: (location: LocationResult) => void;
};

export function LocationPicker({ initialValue, onChange }: Props) {
  const [coords, setCoords] = useState<Coordinates>(
    initialValue ?? { lat: 36.7538, lng: 3.0588 },
  );

  const { data, isFetching } = useReverseGeocode(coords);

  // emit resolved & cached location to parent
  useEffect(() => {
    if (data) onChange(data);
  }, [data, onChange]);

  return (
    <div className="h-[350px] w-full rounded-md overflow-hidden">
      <Map center={[coords.lng, coords.lat]} zoom={12}>
        <MapMarker
          draggable
          longitude={coords.lng}
          latitude={coords.lat}
          onDragEnd={(lngLat) =>
            setCoords({ lat: lngLat.lat, lng: lngLat.lng })
          }
        >
          <MarkerContent>
            <div className="relative">
              <MapPin
                size={28}
                className="fill-black stroke-white dark:fill-white"
              />
              {isFetching && (
                <span className="absolute -top-2 -right-2 size-2 rounded-full bg-orange-500" />
              )}
            </div>
          </MarkerContent>
        </MapMarker>
        <MapControls
          position="bottom-right"
          showZoom
          showCompass
          showLocate
          showFullscreen
        />
      </Map>
    </div>
  );
}
