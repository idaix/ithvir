import { type ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowUpDown } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export type Reservation = {
  id: string;
  fullName: string;
  email: string | null;
  status: "CONFIRMED" | "PENDING" | "CANCELLED" | "REJECTED";
  totalParticipants: number;
  totalAmount: string | number;
  calendar: {
    trip: {
      title: string;
    };
  };
};

const statusColors: Record<Reservation["status"], string> = {
  CONFIRMED: "bg-emerald-500",
  PENDING: "bg-amber-500",
  CANCELLED: "bg-red-500",
  REJECTED: "bg-slate-500",
};

export const columns: ColumnDef<Reservation>[] = [
  {
    accessorKey: "fullName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Guest Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.getValue("fullName")}</div>
        <div className="text-xs text-muted-foreground">
          {row.original.email}
        </div>
      </div>
    ),
  },
  {
    id: "trip",
    accessorFn: (row) => row.calendar.trip.title,
    header: "Trip",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue<Reservation["status"]>("status");
      return (
        <Badge variant="outline" className="flex w-fit items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${statusColors[status]}`}
          />
          <span className="capitalize">{status.toLowerCase()}</span>
        </Badge>
      );
    },
  },
  {
    accessorKey: "totalParticipants",
    header: "Participants",
  },
  {
    accessorKey: "totalAmount",
    header: () => <div className="text-right">Total Amount</div>,
    cell: ({ row }) => (
      <div className="text-right">
        {formatCurrency({
          amount: Number(row.getValue("totalAmount")),
          locale: "ar-DZ",
          currency: "DZD",
        })}
      </div>
    ),
  },
];
