import { useMemo } from "react";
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
import { STATUS_COLORS, STATUS_LABELS, type Reservation } from "./types";
import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/**
 * Returns a restriction reason string if the activity cannot be confirmed/cancelled,
 * or null if the action is allowed.
 */
export function getActivityRestrictionReason(reservation: Reservation): string | null {
  if (reservation.calendar.status === "CANCELLED") {
    return "Activity date is cancelled";
  }
  if (reservation.calendar.trip.status === "DRAFT") {
    return "Activity is still in draft";
  }
  if (new Date(reservation.calendar.startingDate) < new Date()) {
    return "Activity has already started";
  }
  return null;
}

interface ColumnCallbacks {
  onConfirm: (reservation: Reservation) => void;
  onCancel: (reservation: Reservation) => void;
  onView: (reservation: Reservation) => void;
}

/**
 * Create table columns for reservations data table.
 * Memoized to prevent unnecessary recalculations when callbacks change.
 */
export function useReservationColumns(callbacks: ColumnCallbacks) {
  return useMemo(
    () => createColumnsArray(callbacks),
    [callbacks.onConfirm, callbacks.onCancel, callbacks.onView],
  );
}

function createColumnsArray(
  callbacks: ColumnCallbacks,
): ColumnDef<Reservation>[] {
  return [
    {
      id: "trip",
      accessorFn: (row) => row.calendar.trip.title,
      header: "Activity",
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link
            to="/$providerId/$productId"
            params={{
              providerId: row.original.calendar.trip.organization.slug,
              productId: row.original.calendar.trip.slug,
            }}
          >
            <Avatar className="rounded-md">
              <AvatarImage
                src={row.original.calendar.trip.medias[0].url}
                alt={row.original.calendar.trip.title}
              />
              <AvatarFallback>
                {row.original.calendar.trip.title
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
          </Link>
          <Link
            to="/$providerId/$productId"
            params={{
              providerId: row.original.calendar.trip.organization.slug,
              productId: row.original.calendar.trip.slug,
            }}
          >
            <Button variant="link" className="text-sm">
              {row.original.calendar.trip.title}
            </Button>
          </Link>
        </div>
      ),
    },
    {
      accessorKey: "fullName",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-8"
        >
          Guest Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="space-y-1">
          <div className="font-medium">{row.getValue("fullName")}</div>
          {row.original.email && (
            <div className="text-muted-foreground text-xs">
              {row.original.email}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue<Reservation["status"]>("status");
        return (
          <Badge
            variant="outline"
            className="flex w-fit items-center gap-1.5"
            aria-label={`Status: ${STATUS_LABELS[status]}`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${STATUS_COLORS[status]}`}
            />
            <span className="text-xs font-medium">{STATUS_LABELS[status]}</span>
          </Badge>
        );
      },
    },
    {
      accessorKey: "totalParticipants",
      header: "Participants",
      cell: ({ row }) => (
        <span className="text-sm text-center block">
          {row.getValue("totalParticipants")}
        </span>
      ),
    },
    {
      accessorKey: "totalAmount",
      header: () => <div className="text-right text-sm font-medium">Total</div>,
      cell: ({ row }) => (
        <div className="text-right text-sm font-medium">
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
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <ReservationActionMenu
          reservation={row.original}
          callbacks={callbacks}
        />
      ),
    },
  ];
}

/**
 * Action menu for individual reservation row.
 * Extracted to prevent re-rendering entire table on callback changes.
 */
function ReservationActionMenu({
  reservation,
  callbacks,
}: {
  reservation: Reservation;
  callbacks: ColumnCallbacks;
}) {
  const restrictionReason = getActivityRestrictionReason(reservation);
  const isActivityRestricted = restrictionReason !== null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          aria-label={`Actions for ${reservation.fullName}`}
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

        <DropdownMenuItem onClick={() => callbacks.onView(reservation)}>
          <span className="text-sm">View Details</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => callbacks.onConfirm(reservation)}
          disabled={reservation.status === "CONFIRMED" || isActivityRestricted}
          title={isActivityRestricted ? restrictionReason ?? undefined : undefined}
        >
          <span className="text-sm">Confirm Reservation</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => callbacks.onCancel(reservation)}
          disabled={reservation.status === "CANCELLED" || isActivityRestricted}
          title={isActivityRestricted ? restrictionReason ?? undefined : undefined}
          className="text-destructive focus:text-destructive"
        >
          <span className="text-sm">Cancel Reservation</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
