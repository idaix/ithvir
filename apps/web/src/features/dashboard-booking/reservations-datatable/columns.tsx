import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  createdAt: string;
  updatedAt: string;
  calendarId: string;
  phone: string;
};

const statusColors: Record<Reservation["status"], string> = {
  CONFIRMED: "bg-emerald-500",
  PENDING: "bg-amber-500",
  CANCELLED: "bg-red-500",
  REJECTED: "bg-slate-500",
};

export function createColumns(callbacks: {
  onConfirm: (reservation: Reservation) => void;
  onCancel: (reservation: Reservation) => void;
  onView: (reservation: Reservation) => void;
}): ColumnDef<Reservation>[] {
  return [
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
          <div className="text-muted-foreground text-xs">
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
    {
      id: "actions",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const reservation = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>

              <DropdownMenuItem onClick={() => callbacks.onView(reservation)}>
                View reservation
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => callbacks.onConfirm(reservation)}
              >
                Confirm
              </DropdownMenuItem>

              <DropdownMenuItem
                className="text-destructive"
                onClick={() => callbacks.onCancel(reservation)}
              >
                Cancel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];
}
