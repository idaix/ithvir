import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogClose,
  DialogPopup,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogPanel,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Mail, Phone } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { STATUS_COLORS, STATUS_LABELS, type Reservation } from "./types";
import { getActivityRestrictionReason } from "./columns";
import { formatPhoneNumberIntl } from "react-phone-number-input";
import { Link } from "@tanstack/react-router";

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
      <DialogPopup className="max-w-md">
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
              <Link
                to="/$providerId/$productId"
                params={{
                  providerId: reservation.calendar.trip.organization.slug,
                  productId: reservation.calendar.trip.slug,
                }}
              >
                <span className="font-medium line-clamp-1 underline-offset-4 hover:underline">
                  {reservation.calendar.trip.title}
                </span>
              </Link>
            </div>

            {/* Contact Information */}
            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Email
              </span>
              <div className="flex items-start gap-2">
                <span className="font-medium text-xs break-all">
                  {reservation.email || "—"}
                </span>
                {reservation.email && (
                  <a href={`mailto:${reservation.email}`} title="Send Email">
                    <Button variant="outline" size="icon-xs">
                      <Mail className="size-3" />
                    </Button>
                  </a>
                )}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                Phone
              </span>
              <div className="flex items-center gap-2">
                <span className="font-medium text-xs">
                  {formatPhoneNumberIntl(reservation.phone) || "—"}
                </span>
                {reservation.phone && (
                  <a href={`tel:${reservation.phone}`} title="Call">
                    <Button variant="outline" size="icon-xs">
                      <Phone className="size-3" />
                    </Button>
                  </a>
                )}
              </div>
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

        <DialogFooter className="md:grid md:grid-cols-2">
          <DialogClose
            render={
              <Button
                variant="destructive-outline"
                onClick={onCancelClick}
                disabled={
                  reservation.status === "CANCELLED" || isActivityRestricted
                }
              >
                Cancel Reservation
              </Button>
            }
          ></DialogClose>
          <DialogClose
            render={
              <Button
                onClick={onConfirmClick}
                variant="success"
                disabled={
                  reservation.status === "CONFIRMED" || isActivityRestricted
                }
              >
                Confirm Reservation
              </Button>
            }
          ></DialogClose>
        </DialogFooter>
      </DialogPopup>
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
          <AlertDialogCancel variant="ghost">
            Keep Current Status
          </AlertDialogCancel>
          <AlertDialogCancel
            render={
              <Button
                variant={isConfirming ? "success" : "destructive"}
                onClick={onConfirm}
                disabled={isLoading}
                aria-busy={isLoading}
              >
                {isLoading
                  ? "Processing..."
                  : isConfirming
                    ? "Confirm Reservation"
                    : "Cancel Reservation"}
              </Button>
            }
          ></AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
