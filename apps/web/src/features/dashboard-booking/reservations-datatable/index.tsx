import React, { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { ReservationsDataTable } from "./data-table";
import { useReservationColumns } from "./columns";
import { useReservationActionDialog } from "./use-reservation-action-dialog";
import type { Reservation } from "./types";
import {
  ReservationActionConfirmDialog,
  ReservationDetailsDialog,
} from "./dialogs";
import { toast } from "sonner";

export default function ReservationsDataTablePage() {
  const queryClient = useQueryClient();

  // Dialog state management
  const detailsDialog = useReservationDetailsDialog();
  const actionDialog = useReservationActionDialog();

  // Data fetching
  const { data: reservations, isLoading, refetch } = useQuery(
    trpc.booking.listByOrganization.queryOptions(),
  );

  // Mutation for updating reservation status
  const { mutate: updateStatus, isPending: isUpdating } = useMutation({
    ...trpc.booking.updateStatus.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: trpc.booking.listByOrganization.queryKey(),
      });
      actionDialog.closeDialog();
      detailsDialog.closeDialog();
    },
    onError: (error) => {
      console.error("Failed to update reservation status:", error);
      toast.error("Failed to update reservation status:");
    },
  });

  // Column action callbacks
  const columnCallbacks = useMemo(
    () => ({
      onView: (reservation: Reservation) => {
        detailsDialog.openDialog(reservation);
      },
      onConfirm: (reservation: Reservation) => {
        actionDialog.openDialog("CONFIRM", reservation);
      },
      onCancel: (reservation: Reservation) => {
        actionDialog.openDialog("CANCEL", reservation);
      },
    }),
    [detailsDialog, actionDialog],
  );

  // Generate columns with callbacks
  const columns = useReservationColumns(columnCallbacks);

  // Handle action confirmation (confirm or cancel reservation)
  const handleActionConfirm = useCallback(() => {
    if (!actionDialog.reservation) return;

    updateStatus({
      bookingId: actionDialog.reservation.id,
      toStatus: actionDialog.action === "CONFIRM" ? "CONFIRMED" : "CANCELLED",
    });
  }, [actionDialog.reservation, actionDialog.action, updateStatus]);

  return (
    <>
      {/* Main Data Table */}
      <ReservationsDataTable
        columns={columns}
        data={reservations ?? []}
        isLoading={isLoading}
        onRefresh={() => refetch()}
      />

      {/* Reservation Details Dialog */}
      <ReservationDetailsDialog
        reservation={detailsDialog.reservation}
        open={detailsDialog.open}
        onOpenChange={detailsDialog.setOpen}
        onConfirmClick={() => {
          actionDialog.openDialog("CONFIRM", detailsDialog.reservation!);
        }}
        onCancelClick={() => {
          actionDialog.openDialog("CANCEL", detailsDialog.reservation!);
        }}
      />

      {/* Action Confirmation Dialog */}
      <ReservationActionConfirmDialog
        open={actionDialog.open}
        onOpenChange={actionDialog.setOpen}
        action={actionDialog.action}
        reservation={actionDialog.reservation}
        onConfirm={handleActionConfirm}
        isLoading={isUpdating}
      />
    </>
  );
}

/**
 * Hook for managing reservation details dialog state
 */
function useReservationDetailsDialog() {
  const [reservation, setReservation] = useReservation(null);
  const [open, setOpen] = useBoolean(false);

  const openDialog = useCallback((res: Reservation) => {
    setReservation(res);
    setOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setReservation(null);
    setOpen(false);
  }, []);

  return {
    reservation,
    open,
    openDialog,
    closeDialog,
    setOpen,
  };
}

/**
 * Simple state hook for reservation
 */
function useReservation(initial: Reservation | null) {
  const [state, setState] = React.useState(initial);
  return [state, setState] as const;
}

/**
 * Simple boolean state hook
 */
function useBoolean(initial: boolean) {
  const [state, setState] = React.useState(initial);
  return [state, setState] as const;
}
