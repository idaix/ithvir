import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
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
import { format } from "date-fns";
import type { Client } from "./types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface ColumnCallbacks {
  onView: (client: Client) => void;
}

/**
 * Create table columns for clients data table.
 * Memoized to prevent unnecessary recalculations when callbacks change.
 */
export function useClientColumns(callbacks: ColumnCallbacks) {
  return useMemo(
    () => createColumnsArray(callbacks),
    [callbacks.onView],
  );
}

function createColumnsArray(callbacks: ColumnCallbacks): ColumnDef<Client>[] {
  return [
    {
      accessorKey: "fullName",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8"
        >
          Client Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const fullName = row.getValue("fullName") as string;
        const email = row.original.email;
        return (
          <div className="flex items-center gap-2">
            <Avatar className="rounded-md size-8">
              <AvatarFallback className="text-xs">
                {fullName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-0.5">
              <div className="font-medium text-sm">{fullName}</div>
              {email && (
                <div className="text-muted-foreground text-xs">{email}</div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => (
        <span className="text-sm">{row.getValue("phone")}</span>
      ),
    },
    {
      accessorKey: "bookingsCount",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8"
        >
          Bookings
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-sm text-center block">
          {row.getValue("bookingsCount")}
        </span>
      ),
    },
    {
      accessorKey: "totalSpent",
      header: () => <div className="text-right text-sm font-medium">Total Spent</div>,
      cell: ({ row }) => (
        <div className="text-right text-sm font-medium">
          {formatCurrency({
            amount: Number(row.getValue("totalSpent")),
            locale: "ar-DZ",
            currency: "DZD",
          })}
        </div>
      ),
    },
    {
      accessorKey: "lastBookingAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8"
        >
          Last Booking
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const date = row.getValue("lastBookingAt") as string;
        return (
          <span className="text-sm text-muted-foreground">
            {format(new Date(date), "MMM d, yyyy")}
          </span>
        );
      },
    },
    {
      id: "actions",
      enableSorting: false,
      enableHiding: false,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <ClientActionMenu client={row.original} callbacks={callbacks} />
      ),
    },
  ];
}

/**
 * Action menu for individual client row.
 * Extracted to prevent re-rendering entire table on callback changes.
 */
function ClientActionMenu({
  client,
  callbacks,
}: {
  client: Client;
  callbacks: ColumnCallbacks;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          aria-label={`Actions for ${client.fullName}`}
        >
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs font-semibold">
          Actions
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => callbacks.onView(client)}>
          <span className="text-sm">View Details</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
