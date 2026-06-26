import {
  Map,
  MapMarker,
  MarkerContent,
  MarkerLabel,
  MarkerPopup,
} from "@/components/ui/map";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface DestinationLocation {
  id: string;
  name: string;
  description: string | null;
  type: string;
  time: string | null;
  locationId: string;
  tripId: string;
  order: number;
  location: {
    id: string;
    city: string | null;
    address: string | null;
    longitude: string;
    latitude: string;
    country: string | null;
  };
}

interface DestinationMapProps {
  destinationLocations: DestinationLocation[];
}

const typeColors: Record<string, string> = {
  default: "bg-primary",
};

function getCenter(locations: DestinationLocation[]): [number, number] {
  const valid = locations.filter(
    (d) => d.location.longitude && d.location.latitude,
  );

  if (valid.length === 0) return [0, 0];

  const avgLng =
    valid.reduce((sum, d) => sum + parseFloat(d.location.longitude), 0) /
    valid.length;
  const avgLat =
    valid.reduce((sum, d) => sum + parseFloat(d.location.latitude), 0) /
    valid.length;

  return [avgLng, avgLat];
}

function getBounds(locations: DestinationLocation[]) {
  const lons = locations.map((d) => parseFloat(d.location.longitude));
  const lats = locations.map((d) => parseFloat(d.location.latitude));

  return {
    minLng: Math.min(...lons),
    maxLng: Math.max(...lons),
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
  };
}

function getZoom(locations: DestinationLocation[]): number {
  const valid = locations.filter(
    (d) => d.location.longitude && d.location.latitude,
  );

  if (valid.length <= 1) return 14;

  const { minLng, maxLng, minLat, maxLat } = getBounds(valid);
  const lngDelta = maxLng - minLng;
  const latDelta = maxLat - minLat;
  const maxDelta = Math.max(lngDelta, latDelta);

  if (maxDelta === 0) return 14;

  const zoom = Math.log2(360 / maxDelta);

  return Math.min(Math.max(Math.round(zoom) - 1, 2), 18);
}

export function DestinationMap({ destinationLocations }: DestinationMapProps) {
  const validLocations = destinationLocations.filter(
    (d) => d.location.longitude && d.location.latitude,
  );
  const center = getCenter(destinationLocations);
  const zoom = getZoom(destinationLocations);

  return (
    <div className="h-125 w-full overflow-hidden rounded-md border">
      <Map center={center} zoom={zoom} minZoom={zoom}>
        {validLocations.map((place) => {
          const lng = parseFloat(place.location.longitude);
          const lat = parseFloat(place.location.latitude);
          const color = typeColors[place.type] || typeColors.default;

          return (
            <MapMarker key={place.id} longitude={lng} latitude={lat}>
              <MarkerContent>
                <div
                  className={`size-5 cursor-pointer rounded-full border-2 border-primary-foreground ${color} shadow-lg transition-transform hover:scale-110`}
                />
              </MarkerContent>

              <MarkerPopup className="w-64 p-0">
                <div className="p-4">
                  <div>
                    <h3 className="text-foreground leading-tight font-semibold">
                      {place.name}
                    </h3>
                  </div>

                  {place.time && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {format(place.time, "'at' HH:mm", { locale: fr })}
                    </p>
                  )}
                </div>
              </MarkerPopup>
            </MapMarker>
          );
        })}
      </Map>
    </div>
  );
}
