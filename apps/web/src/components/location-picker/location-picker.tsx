import { useEffect, useState, type ReactNode } from "react";
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@/components/ui/map";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

import { useReverseGeocode } from "./hooks/use-reverse-geocode";
import {
  useForwardGeocode,
  type SearchResult,
} from "./hooks/use-forward-geocode";
import type { Coordinates, LocationResult } from "./types";
import {
  Autocomplete,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompleteStatus,
} from "@/components/ui/autocomplete";
import { Spinner } from "@/components/ui/spinner";

type Props = {
  initialValue?: Coordinates;
  onConfirm: (location: LocationResult) => void;
};

export function LocationPicker({ initialValue, onConfirm }: Props) {
  const [coords, setCoords] = useState<Coordinates>(
    initialValue ?? { lat: 36.7538, lng: 3.0588 },
  );

  const [query, setQuery] = useState("");

  const { data: searchResults, isFetching: searching } =
    useForwardGeocode(query);

  const { data: resolvedLocation, isFetching: resolving } =
    useReverseGeocode(coords);
  const canConfirm = !!resolvedLocation && !resolving;

  let status: ReactNode = `${searchResults?.length} result${searchResults?.length === 1 ? "" : "s"} found`;
  if (searching) {
    status = (
      <span className="flex items-center justify-between gap-2 text-muted-foreground">
        Searching...
        <Spinner className="size-4.5 sm:size-4" />
      </span>
    );
  } else if (searchResults?.length === 0 && query) {
    status = (
      <span className="font-normal text-muted-foreground text-sm">
        "{query}" not find!
      </span>
    );
  }

  const shouldRenderPopup = query !== "";

  return (
    <div className="space-y-3">
      {/* Search */}
      <Autocomplete
        filter={null}
        items={searchResults}
        itemToStringValue={(item: unknown) => (item as SearchResult).name}
        onValueChange={setQuery}
        value={query}
      >
        <AutocompleteInput placeholder="e.g. Pulp Fiction or 1994" />
        {shouldRenderPopup && (
          <AutocompletePopup aria-busy={searching || undefined}>
            <AutocompleteStatus className="text-muted-foreground">
              {status}
            </AutocompleteStatus>
            <AutocompleteList>
              {(item: SearchResult) => (
                <AutocompleteItem
                  onClick={() => {
                    setCoords(item.coordinates);
                  }}
                  key={item.id}
                  value={item}
                >
                  <div className="flex w-full flex-col gap-1">
                    <div className="font-medium">{item.name}</div>
                    <div className="text-muted-foreground text-xs">
                      {item.coordinates.lat}
                    </div>
                  </div>
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompletePopup>
        )}
      </Autocomplete>

      {/* Map */}
      <div className="h-[350px] w-full rounded-md overflow-hidden">
        <Map center={[coords.lng, coords.lat]} zoom={12}>
          <MapControls
            position="bottom-right"
            showZoom
            showCompass
            showLocate
            showFullscreen
          />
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

      {/* Preview */}
      <div className="rounded-md border p-3 text-sm">
        {resolving && <p className="text-muted-foreground">Resolving…</p>}

        {!resolving && resolvedLocation && (
          <>
            <p className="font-medium">
              {resolvedLocation.city ?? "Unknown location"}
            </p>
            <p className="text-xs text-muted-foreground">
              {resolvedLocation.displayName}
            </p>
          </>
        )}
      </div>

      {/* Confirm */}
      <Button
        type="button"
        disabled={!canConfirm}
        onClick={() => onConfirm(resolvedLocation!)}
        className="w-full"
      >
        Confirm location
      </Button>
    </div>
  );
}
