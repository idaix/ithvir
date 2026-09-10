import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import React, { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	CardFrame,
	CardFrameAction,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import { trpc } from "@/utils/trpc";
import { CreateReservationSheet } from "./create-reservation-sheet";
import {
	ReservationActionConfirmDialog,
	ReservationDetailsDialog,
} from "./dialogs";
import { useReservationActionDialog } from "./hooks/use-reservation-action-dialog";
import { ReservationsFilters } from "./reservations-filters";
import { ReservationsList } from "./reservations-list";
import type { Reservation } from "./types";
import { useCreateReservationSheet } from "./use-create-reservation-sheet";

interface ReservationsDataTablePageProps {
	tripId?: string;
	status?: string;
	source?: string;
	createdAtFrom?: string;
	createdAtTo?: string;
}

function toDateInput(value?: string, endOfDay = false): Date | undefined {
	if (!value) return undefined;
	const parts = value.split("-").map(Number);
	if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
	const [y, m, d] = parts as [number, number, number];
	const date = new Date(y, m - 1, d);
	if (Number.isNaN(date.getTime())) return undefined;
	if (endOfDay) date.setHours(23, 59, 59, 999);
	else date.setHours(0, 0, 0, 0);
	return date;
}

export default function ReservationsDataTablePage({
	tripId,
	status,
	source,
	createdAtFrom,
	createdAtTo,
}: ReservationsDataTablePageProps) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	// Dialog state management
	const detailsDialog = useReservationDetailsDialog();
	const actionDialog = useReservationActionDialog();
	const createSheet = useCreateReservationSheet();

	// Trips for selectable filter (by reservation/trip)
	const tripsQuery = useQuery(trpc.trip.getByOrganization.queryOptions());
	const trips = useMemo(
		() => (tripsQuery.data ?? []).map((t) => ({ id: t.id, title: t.title })),
		[tripsQuery.data],
	);

	// Data fetching (infinite scroll) - server side filtering
	const queryFilters = useMemo(
		() => ({
			tripId,
			status: status as Reservation["status"] | undefined,
			source: source as "SYSTEM" | "AGENT" | undefined,
			createdAtFrom: toDateInput(createdAtFrom),
			createdAtTo: toDateInput(createdAtTo, true),
		}),
		[tripId, status, source, createdAtFrom, createdAtTo],
	);

	const { data, isPending, isFetchingNextPage, hasNextPage, fetchNextPage } =
		useInfiniteQuery(
			trpc.booking.listByOrganizationPage.infiniteQueryOptions(queryFilters, {
				getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
			}),
		);

	const reservations = useMemo(
		() => data?.pages.flatMap((page) => page.items) ?? [],
		[data],
	);

	const totalReservations = data?.pages[0]?.total ?? 0;

	const updateSearch = useCallback(
		(partial: Record<string, string | undefined>) => {
			navigate({
				to: "/dashboard/reservations",
				search: ((prev: Record<string, string | undefined>) => {
					const next = { ...prev, ...partial };
					for (const k of Object.keys(next)) {
						if (next[k] === undefined) delete next[k];
					}
					return next;
				}) as unknown as Record<string, unknown>,
			});
		},
		[navigate],
	);

	const handleClearAll = useCallback(() => {
		navigate({
			to: "/dashboard/reservations",
			search: {} as unknown as Record<string, unknown>,
		});
	}, [navigate]);

	// Mutation for updating reservation status
	const { mutate: updateStatus, isPending: isUpdating } = useMutation({
		...trpc.booking.updateStatus.mutationOptions(),
		onSuccess: () => {
			queryClient.invalidateQueries(
				trpc.booking.listByOrganizationPage.pathFilter(),
			);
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
			<CardFrame>
				<CardFrameHeader>
					<CardFrameTitle>Reservations</CardFrameTitle>
					<CardFrameDescription>
						{totalReservations} reservation{totalReservations !== 1 ? "s" : ""}
					</CardFrameDescription>
					<CardFrameAction>
						<Button onClick={createSheet.onOpen}>
							<Plus className="size-4" />
							<span className="hidden sm:inline">Create reservation</span>
							<span className="sm:hidden">Create</span>
						</Button>
					</CardFrameAction>
				</CardFrameHeader>
				{/* Reservations list */}

				<CardFrameHeader>
					<ReservationsFilters
						tripId={tripId}
						status={status}
						source={source}
						from={createdAtFrom}
						to={createdAtTo}
						trips={trips}
						tripsLoading={tripsQuery.isPending}
						onTripChange={(v) => updateSearch({ tripId: v })}
						onStatusChange={(v) => updateSearch({ status: v })}
						onSourceChange={(v) => updateSearch({ source: v })}
						onFromChange={(v) => updateSearch({ from: v })}
						onToChange={(v) => updateSearch({ to: v })}
						onClear={handleClearAll}
					/>
				</CardFrameHeader>
				<ReservationsList
					reservations={reservations}
					isLoading={isPending}
					hasNextPage={hasNextPage}
					isFetchingNextPage={isFetchingNextPage}
					onLoadMore={() => fetchNextPage()}
					callbacks={columnCallbacks}
				/>
			</CardFrame>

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
