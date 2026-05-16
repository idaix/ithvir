import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Map,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@/components/ui/map";
import { MapPin, Search, Map as MapIcon, X } from "lucide-react";

import { useReverseGeocode } from "./hooks/use-reverse-geocode";
import { useForwardGeocode } from "./hooks/use-forward-geocode";
import type { Coordinates, LocationResult, SearchResult } from "./types";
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
  onChange: (location: LocationResult) => void;
};

export function LocationPicker({ initialValue, onChange }: Props) {
  // saving coordinates
  const [coords, setCoords] = useState<Coordinates>(
    initialValue ?? { lat: 36.7538, lng: 3.0588 },
  );

  // saving search query
  const [query, setQuery] = useState("");

  // ✅ Store the latest onChange in a ref — stable across renders,
  //    always up-to-date, never triggers effects
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const { data: searchResults, isFetching: searching } =
    useForwardGeocode(query);
  const { data: resolvedLocation, isFetching: resolving } =
    useReverseGeocode(coords);

  // // use hooks / get location (coordinates city name, state... ) by query
  // const { data: searchResults, isFetching: searching } =
  //   useForwardGeocode(query);

  // // use hooks / get location (city name ) by coordinates
  // // thats what its called reverse, it reverse coordinates (lat, lng) into user friendly info
  // const { data: resolvedLocation, isFetching: resolving } =
  //   useReverseGeocode(coords);

  // // emit resolved & cached location to parent
  // useEffect(() => {
  //   if (resolvedLocation) onChange(resolvedLocation);
  // }, [resolvedLocation, onChange]);

  useEffect(() => {
    if (resolvedLocation) onChangeRef.current(resolvedLocation);
  }, [resolvedLocation]);

  // Clear search handler
  const handleClearSearch = () => {
    setQuery("");
  };

  // used in auto complete
  let status: ReactNode = (
    <span className="flex items-center gap-2 text-slate-500">
      <MapIcon className="h-4 w-4" />
      {searchResults?.length} result{searchResults?.length === 1 ? "" : "s"}{" "}
      found
    </span>
  );

  // used in auto complete
  if (searching) {
    status = (
      <span className="flex items-center justify-between gap-2 text-slate-500">
        <span className="flex items-center gap-2">
          <Search className="h-4 w-4 animate-pulse" />
          Searching locations...
        </span>
        <Spinner className="h-4 w-4 text-blue-500" />
      </span>
    );
  } else if (searchResults?.length === 0 && query) {
    status = (
      <span className="flex items-center gap-2 font-normal text-slate-400 text-sm">
        <X className="h-4 w-4" />
        No results found for "{query}"
      </span>
    );
  }

  // used in auto complete
  const shouldRenderPopup = query !== "";

  return (
    <div className="space-y-4">
      {/* Search */}
      <Autocomplete
        filter={null}
        items={searchResults}
        itemToStringValue={(item: unknown) => (item as SearchResult).name}
        onValueChange={setQuery}
        value={query}
      >
        <AutocompleteInput placeholder="e.g. Bordj Bou Arreridj" />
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
      {/* Map Container */}
      <div className="relative group">
        <div className="h-80 w-full rounded-lg overflow-hidden border border-border shadow-inner bg-muted">
          <Map center={[coords.lng, coords.lat]} zoom={13}>
            <MapControls
              position="bottom-right"
              showZoom
              showCompass
              showLocate
              showFullscreen
              className="m-3"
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
                <div className="relative">
                  <div className="absolute -inset-2 bg-primary/20 rounded-full animate-pulse" />
                  <MapPin
                    size={32}
                    className="relative fill-primary stroke-primary-foreground drop-shadow-lg transition-transform hover:scale-110"
                    strokeWidth={2.5}
                  />
                </div>
              </MarkerContent>
            </MapMarker>
          </Map>
        </div>

        {/* Map Overlay Hint */}
        <div className="absolute top-3 left-3 bg-background/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-medium text-foreground shadow-sm border border-border pointer-events-none">
          Drag pin to adjust
        </div>
      </div>

      {/* Location Preview Card */}
      <div className="bg-linear-to-br from-muted/50 to-background rounded-lg border border-border p-4 shadow-sm">
        {resolving ? (
          <div className="flex items-center gap-3 text-muted-foreground">
            <div className="relative">
              <div className="w-8 h-8 rounded-full border-2 border-muted border-t-primary animate-spin" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Resolving address...
              </p>
              <p className="text-xs text-muted-foreground">
                Fetching location details
              </p>
            </div>
          </div>
        ) : resolvedLocation ? (
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground text-base leading-tight">
                {resolvedLocation.city ?? "Unknown location"}
              </p>
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {resolvedLocation.name}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary">
                  {coords.lat.toFixed(6)}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary">
                  {coords.lng.toFixed(6)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-muted-foreground">
            <MapPin className="h-5 w-5" />
            <p className="text-sm">Select a location to see details</p>
          </div>
        )}
      </div>
    </div>
  );
}
