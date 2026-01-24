export type Coordinates = {
  lat: number;
  lng: number;
};

export type LocationResult = {
  coordinates: Coordinates;
  city?: string;
  state?: string;
  country?: string;
  displayName?: string;
};
