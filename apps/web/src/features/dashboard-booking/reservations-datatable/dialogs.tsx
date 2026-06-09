import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { STATUS_COLORS, STATUS_LABELS, type Reservation } from "./types";
import { getActivityRestrictionReason } from "./columns";

interface ReservationDetailsDialogProps {
  reservation: Reservation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmClick: () => void;
  onCancelClick: () => void;
}

export function ReservationDetailsDialog({
  reservation,
  open,
  onOpenChange,
  onConfirmClick,
  onCancelClick,
}: ReservationDetailsDialogProps) {
  if (!reservation) return null;

  const restrictionReason = getActivityRestrictionReason(reservation);
  const isActivityRestricted = restrictionReason !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Reservation Details</DialogTitle>
          <DialogDescription>
            Review the reservation details before taking action.
          </DialogDescription>
        </DialogHeader>

        <DialogPanel className="space-y-4">
          {isActivityRestricted && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p className="text-xs font-medium">
                Actions unavailable: {restrictionReason}
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 text-sm">
            {/* Guest Information */}
            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Guest Name
              </span>
              <span className="font-medium">{reservation.fullName}</span>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Trip
              </span>
              <span className="font-medium">
                {reservation.calendar.trip.title}
              </span>
            </div>

            {/* Contact Information */}
            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Email
              </span>
              <span className="font-medium text-xs">
                {reservation.email || "—"}
              </span>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Phone
              </span>
              <span className="font-medium text-xs">
                {reservation.phone || "—"}
              </span>
            </div>

            {/* Booking Details */}
            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Participants
              </span>
              <span className="font-medium">
                {reservation.totalParticipants}
              </span>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Total Amount
              </span>
              <span className="font-medium">
                {formatCurrency({
                  amount: Number(reservation.totalAmount),
                  locale: "ar-DZ",
                  currency: "DZD",
                })}
              </span>
            </div>

            {/* Status */}
            <div className="col-span-2 pt-2">
              <span className="mb-2 block text-xs font-semibold text-muted-foreground">
                Current Status
              </span>
              <Badge
                variant="outline"
                className="flex w-fit items-center gap-1.5"
              >
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    STATUS_COLORS[reservation.status]
                  }`}
                />
                <span className="text-xs font-medium">
                  {STATUS_LABELS[reservation.status]}
                </span>
              </Badge>
            </div>
          </div>
        </DialogPanel>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={onCancelClick}
            disabled={reservation.status === "CANCELLED" || isActivityRestricted}
          >
            Cancel Reservation
          </Button>
          <Button
            onClick={onConfirmClick}
            disabled={reservation.status === "CONFIRMED" || isActivityRestricted}
          >
            Confirm Reservation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ReservationActionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: "CONFIRM" | "CANCEL" | null;
  reservation: Reservation | null;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function ReservationActionConfirmDialog({
  open,
  onOpenChange,
  action,
  reservation,
  onConfirm,
  isLoading,
}: ReservationActionConfirmDialogProps) {
  const isConfirming = action === "CONFIRM";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isConfirming ? "Confirm reservation?" : "Cancel reservation?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isConfirming
              ? `Are you sure you want to confirm the reservation for "${reservation?.fullName}"?`
              : `Are you sure you want to cancel the reservation for "${reservation?.fullName}"?`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogClose
            render={<Button variant="outline">Keep Current Status</Button>}
          ></AlertDialogClose>

          <Button
            variant={isConfirming ? "default" : "destructive"}
            onClick={onConfirm}
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? "Processing..." : isConfirming ? "Confirm" : "Cancel"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
