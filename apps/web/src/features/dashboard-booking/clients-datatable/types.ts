export type Client = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  bookingsCount: number;
  totalSpent: string | number;
  lastBookingAt: string;
};
