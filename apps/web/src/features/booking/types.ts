export type PriceItem = {
  id: string;
  name: string;
  price: unknown;
  minAge?: number | null;
  maxAge?: number | null;
};
export type AddonItem = { id: string; label: string; price: unknown };

export type CalendarItem = {
  id: string;
  startingDate: string;
  endingDate: string;
  availablePlaces: number;
  status: string;
};

export type TripData = {
  id: string;
  title: string;
  prices: PriceItem[];
  addons: AddonItem[];
  calendars: CalendarItem[];
  organization: { name: string };
};

export type BookingWizardProps = {
  trip: TripData;
  initialCalendarId?: string;
  onSuccess?: () => void;
  onClose?: () => void;
};

export type ContactValues = {
  fullName: string;
  email: string;
  phone: string;
};
