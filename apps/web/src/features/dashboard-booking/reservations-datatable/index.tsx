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

export default function ReservationsDatatable() {
	const queryClient = useQueryClient();
	const [selectedReservation, setSelectedReservation] =
		useState<Reservation | null>(null);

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
		onConfirm: (id) => updateStatus({ bookingId: id, toStatus: "CONFIRMED" }),
		onCancel: (id) => updateStatus({ bookingId: id, toStatus: "CANCELLED" }),
		onView: (reservation) => setSelectedReservation(reservation),
	});

	// Simple handlers for the ticket buttons as requested
	const handleAccept = (id: string) => {
		updateStatus({ bookingId: id, toStatus: "CONFIRMED" });
	};

	const handleRefuse = (id: string) => {
		updateStatus({ bookingId: id, toStatus: "CANCELLED" });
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
								onClick={() => {
									handleRefuse(selectedReservation.id);
									setSelectedReservation(null);
								}}
								disabled={selectedReservation.status === "CANCELLED"}
							>
								Cancel Reservation
							</Button>
							<Button
								onClick={() => {
									handleAccept(selectedReservation.id);
									setSelectedReservation(null);
								}}
								disabled={selectedReservation.status === "CONFIRMED"}
							>
								Confirm Reservation
							</Button>
						</DialogFooter>
					</DialogContent>
				)}
			</Dialog>
		</>
	);
}
