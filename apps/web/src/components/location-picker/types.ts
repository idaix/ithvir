export type Coordinates = {
  lat: number;
  lng: number;
};

export type LocationResult = {
  coordinates: Coordinates;
  name?: string;
  city?: string;
  state?: string;
  address?: string;
  country?: string;
  postcode?: string;
};

export type SearchResult = {
  id: string;
  name: string;
  coordinates: Coordinates;
};
