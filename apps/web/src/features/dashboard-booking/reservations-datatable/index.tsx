import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import { trpc } from "@/utils/trpc";
import { createColumns, type Reservation } from "./columns";
import { ReservationsDataTable } from "./data-table";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function ReservationsDatatable() {
  const queryClient = useQueryClient();
  const [selectedReservation, setSelectedReservation] =
    useState<Reservation | null>(null);
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    action: "CONFIRM" | "CANCEL";
    reservation: Reservation | null;
  }>({
    open: false,
    action: "CONFIRM",
    reservation: null,
  });

  const { data: reservations, isLoading } = useQuery(
    trpc.booking.listByOrganization.queryOptions(),
  );

  const { mutate: updateStatus } = useMutation({
    ...trpc.booking.updateStatus.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  const columns = createColumns({
    onConfirm: (reservation) =>
      setActionDialog({
        open: true,
        action: "CONFIRM",
        reservation,
      }),

    onCancel: (reservation) =>
      setActionDialog({
        open: true,
        action: "CANCEL",
        reservation,
      }),

    onView: (reservation) => setSelectedReservation(reservation),
  });

  const handleActionConfirm = () => {
    if (!actionDialog.reservation) return;

    updateStatus({
      bookingId: actionDialog.reservation.id,
      toStatus: actionDialog.action === "CONFIRM" ? "CONFIRMED" : "CANCELLED",
    });

    setActionDialog({
      open: false,
      action: "CONFIRM",
      reservation: null,
    });

    setSelectedReservation(null);
  };
  return (
    <>
      <ReservationsDataTable
        columns={columns}
        data={reservations ?? []}
        isLoading={isLoading}
      />

      <Dialog
        open={!!selectedReservation}
        onOpenChange={(open) => {
          if (!open) setSelectedReservation(null);
        }}
      >
        {selectedReservation && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reservation Details</DialogTitle>
              <DialogDescription>
                Review the reservation details before confirming or rejecting.
              </DialogDescription>
            </DialogHeader>
            <DialogPanel className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="mb-1 block text-muted-foreground">
                    Guest Name
                  </span>
                  <span className="font-medium">
                    {selectedReservation.fullName}
                  </span>
                </div>
                <div>
                  <span className="mb-1 block text-muted-foreground">Trip</span>
                  <span className="font-medium">
                    {selectedReservation.calendar.trip.title}
                  </span>
                </div>
                <div>
                  <span className="mb-1 block text-muted-foreground">
                    Email
                  </span>
                  <span className="font-medium">
                    {selectedReservation.email || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="mb-1 block text-muted-foreground">
                    Phone
                  </span>
                  <span className="font-medium">
                    {selectedReservation.phone || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="mb-1 block text-muted-foreground">
                    Participants
                  </span>
                  <span className="font-medium">
                    {selectedReservation.totalParticipants}
                  </span>
                </div>
                <div>
                  <span className="mb-1 block text-muted-foreground">
                    Total Amount
                  </span>
                  <span className="font-medium">
                    {formatCurrency({
                      amount: Number(selectedReservation.totalAmount),
                      locale: "ar-DZ",
                      currency: "DZD",
                    })}
                  </span>
                </div>
                <div className="col-span-2 mt-2">
                  <span className="mb-1 block text-muted-foreground">
                    Status
                  </span>
                  <Badge
                    variant="outline"
                    className="flex w-fit items-center gap-1.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`size-1.5 rounded-full ${
                        selectedReservation.status === "CONFIRMED"
                          ? "bg-emerald-500"
                          : selectedReservation.status === "PENDING"
                            ? "bg-amber-500"
                            : selectedReservation.status === "CANCELLED"
                              ? "bg-red-500"
                              : "bg-slate-500"
                      }`}
                    />
                    <span className="capitalize">
                      {selectedReservation.status.toLowerCase()}
                    </span>
                  </Badge>
                </div>
              </div>
            </DialogPanel>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() =>
                  setActionDialog({
                    open: true,
                    action: "CANCEL",
                    reservation: selectedReservation,
                  })
                }
                disabled={selectedReservation.status === "CANCELLED"}
              >
                Cancel Reservation
              </Button>
              <Button
                onClick={() =>
                  setActionDialog({
                    open: true,
                    action: "CONFIRM",
                    reservation: selectedReservation,
                  })
                }
                disabled={selectedReservation.status === "CONFIRMED"}
              >
                Confirm Reservation
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
      <AlertDialog
        open={actionDialog.open}
        onOpenChange={(open) =>
          setActionDialog((prev) => ({
            ...prev,
            open,
          }))
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {actionDialog.action === "CONFIRM"
                ? "Confirm reservation?"
                : "Cancel reservation?"}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {actionDialog.action === "CONFIRM"
                ? `Are you sure you want to confirm the reservation for "${actionDialog.reservation?.fullName}"?`
                : `Are you sure you want to cancel the reservation for "${actionDialog.reservation?.fullName}"?`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogClose
              render={<Button variant="secondary">Keep Current Status</Button>}
            ></AlertDialogClose>

            <AlertDialogClose
              render={
                <Button
                  variant={
                    actionDialog.action === "CONFIRM"
                      ? "success"
                      : "destructive"
                  }
                  onClick={handleActionConfirm}
                >
                  {actionDialog.action === "CONFIRM"
                    ? "Confirm Reservation"
                    : "Cancel Reservation"}
                </Button>
              }
            ></AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
