import { useState } from "react";
import { Map, MapMarker, MarkerContent } from "@/components/ui/map";
import { MapPin } from "lucide-react";
import { useReverseGeocode } from "./hooks/use-reverse-geocode";
import type { Coordinates, LocationResult } from "./types";

type Props = {
  initialValue?: Coordinates;
  onChange: (location: LocationResult) => void;
};

export function LocationPicker({ initialValue, onChange }: Props) {
  const [coords, setCoords] = useState<Coordinates>(
    initialValue ?? { lat: 36.7538, lng: 3.0588 },
  );

  const { location } = useReverseGeocode(coords);

  // expose resolved data to parent form
  if (location) {
    onChange(location);
  }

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
            <MapPin
              size={28}
              className="fill-black stroke-white dark:fill-white"
            />
          </MarkerContent>
        </MapMarker>
      </Map>
    </div>
  );
}
