import { Link } from "@tanstack/react-router";
import { Plus, TicketPlus } from "lucide-react";
import {
	Card,
	CardContent,
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import { CreateReservationSheet } from "@/features/dashboard-booking/reservations-datatable/create-reservation-sheet";
import { useCreateReservationSheet } from "@/features/dashboard-booking/reservations-datatable/use-create-reservation-sheet";

const buttonClass =
	"group flex w-full items-center gap-3 rounded-2xl border border-border bg-muted/20 p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/40";

function IconBadge({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
			{children}
		</div>
	);
}

export function QuickActions() {
	const onOpen = useCreateReservationSheet((s) => s.onOpen);

	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<CardFrameTitle>Quick actions</CardFrameTitle>
				<CardFrameDescription>
					Jump straight into common tasks.
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardContent className="flex flex-col gap-2">
					<Link
						to="/dashboard/trips/create/$tripId"
						params={{ tripId: "new" }}
						className={buttonClass}
					>
						<IconBadge>
							<Plus className="size-5 text-primary" />
						</IconBadge>
						<div className="min-w-0">
							<p className="font-semibold text-sm">Create trip</p>
							<p className="text-muted-foreground text-xs">
								Start a new activity draft
							</p>
						</div>
					</Link>

					<button type="button" onClick={onOpen} className={buttonClass}>
						<IconBadge>
							<TicketPlus className="size-5 text-primary" />
						</IconBadge>
						<div className="min-w-0">
							<p className="font-semibold text-sm">Create reservation</p>
							<p className="text-muted-foreground text-xs">
								Book a guest on their behalf
							</p>
						</div>
					</button>
				</CardContent>
			</Card>
			<CreateReservationSheet />
		</CardFrame>
	);
}
