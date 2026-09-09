import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CalendarX2, Plus, X } from "lucide-react";
import React, { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { trpc } from "@/utils/trpc";
import { useReservationColumns } from "./columns";
import { CreateReservationSheet } from "./create-reservation-sheet";
import { ReservationsDataTable } from "./data-table";
import {
	ReservationActionConfirmDialog,
	ReservationDetailsDialog,
} from "./dialogs";
import { useReservationActionDialog } from "./hooks/use-reservation-action-dialog";
import { MobileReservationsList } from "./mobile-reservations-list";
import type { Reservation } from "./types";
import { useCreateReservationSheet } from "./use-create-reservation-sheet";

interface ReservationsDataTablePageProps {
	tripId?: string;
}

export default function ReservationsDataTablePage({
	tripId,
}: ReservationsDataTablePageProps) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	// Dialog state management
	const detailsDialog = useReservationDetailsDialog();
	const actionDialog = useReservationActionDialog();
	const createSheet = useCreateReservationSheet();

	// Data fetching
	const {
		data: reservations,
		isLoading,
		refetch,
	} = useQuery(trpc.booking.listByOrganization.queryOptions({ tripId }));

	const activeTripTitle = useMemo(() => {
		if (!tripId) return undefined;
		const trip = (reservations ?? []).find((r) => r.calendar.trip.id === tripId)
			?.calendar.trip;
		return trip?.title;
	}, [tripId, reservations]);

	const handleClearTripFilter = useCallback(() => {
		navigate({
			to: "/dashboard/reservations",
			search: { tripId: undefined },
		});
	}, [navigate]);

	// Mutation for updating reservation status
	const { mutate: updateStatus, isPending: isUpdating } = useMutation({
		...trpc.booking.updateStatus.mutationOptions(),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: trpc.booking.listByOrganization.queryKey({ tripId }),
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
			{/* Active trip filter indicator */}
			{tripId && (
				<div className="mb-4 flex flex-wrap items-center gap-2">
					<Badge variant="secondary" className="gap-1.5 px-2.5 py-1">
						<CalendarX2 className="h-3.5 w-3.5" />
						{activeTripTitle
							? `Showing reservations for ${activeTripTitle}`
							: "Filtered by trip"}
					</Badge>
					<Button variant="outline" size="sm" onClick={handleClearTripFilter}>
						<X className="h-3.5 w-3.5" />
						Clear filter
					</Button>
				</div>
			)}

			{/* Header */}
			<div className="mb-4 flex items-center justify-between">
				<p className="text-muted-foreground text-sm">
					{(reservations ?? []).length} reservation
					{(reservations ?? []).length !== 1 ? "s" : ""}
				</p>
				<Button onClick={createSheet.onOpen}>
					<Plus className="size-4" />
					<span className="hidden sm:inline">Create reservation</span>
					<span className="sm:hidden">Create</span>
				</Button>
			</div>

			{/* Main Data Table (desktop) */}
			<div className="hidden md:block">
				<ReservationsDataTable
					columns={columns}
					data={reservations ?? []}
					isLoading={isLoading}
					onRefresh={() => refetch()}
				/>
			</div>

			{/* Collapsible card list (mobile) */}
			<div className="md:hidden">
				<MobileReservationsList
					reservations={reservations ?? []}
					isLoading={isLoading}
					callbacks={columnCallbacks}
				/>
			</div>

			{/* Reservation Details Dialog */}
			<ReservationDetailsDialog
				reservation={detailsDialog.reservation}
				open={detailsDialog.open}
				onOpenChange={detailsDialog.setOpen}
				onConfirmClick={() => {
					if (detailsDialog.reservation) {
						actionDialog.openDialog("CONFIRM", detailsDialog.reservation);
					}
				}}
				onCancelClick={() => {
					if (detailsDialog.reservation) {
						actionDialog.openDialog("CANCEL", detailsDialog.reservation);
					}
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

			{/* Create Reservation Sheet */}
			<CreateReservationSheet />
		</>
	);
}

/**
 * Hook for managing reservation details dialog state
 */
function useReservationDetailsDialog() {
	const [reservation, setReservation] = useReservation(null);
	const [open, setOpen] = useBoolean(false);

	const openDialog = useCallback(
		(res: Reservation) => {
			setReservation(res);
			setOpen(true);
		},
		[setOpen, setReservation],
	);

	const closeDialog = useCallback(() => {
		setReservation(null);
		setOpen(false);
	}, [setReservation, setOpen]);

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
