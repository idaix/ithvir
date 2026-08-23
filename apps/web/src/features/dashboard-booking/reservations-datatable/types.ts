export type ReservationStatus =
  | "CONFIRMED"
  | "PENDING"
  | "CANCELLED"
  | "REJECTED";

export type Reservation = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  status: ReservationStatus;
  totalParticipants: number;
  totalAmount: string | number;
  calendar: {
    startingDate: string;
    status: "ACTIVE" | "CANCELLED" | "FULL";
    trip: {
      title: string;
      id: string;
      slug: string;
      status: "DRAFT" | "PUBLISHED" | "IN_PROGRESS" | "COMPLETED" | "ARCHIVED";
      organization: {
        slug: string;
      };
      medias: { url: string }[];
    };
  };
  createdAt: string;
  updatedAt: string;
  calendarId: string;
};

export const STATUS_COLORS: Record<ReservationStatus, string> = {
  CONFIRMED: "bg-emerald-500",
  PENDING: "bg-amber-500",
  CANCELLED: "bg-red-500",
  REJECTED: "bg-slate-500",
};

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  CONFIRMED: "Confirmed",
  PENDING: "Pending",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
};
