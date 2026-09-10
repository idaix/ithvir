import { useState } from "react";
import { Tuning2, X } from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

type TripOption = { id: string; title: string };

interface ReservationsFiltersProps {
	tripId?: string;
	status?: string;
	source?: string;
	from?: string;
	to?: string;
	trips: TripOption[];
	tripsLoading?: boolean;
	onTripChange: (value: string | undefined) => void;
	onStatusChange: (value: string | undefined) => void;
	onSourceChange: (value: string | undefined) => void;
	onFromChange: (value: string | undefined) => void;
	onToChange: (value: string | undefined) => void;
	onClear: () => void;
}

const activeCount = (p: ReservationsFiltersProps) =>
	[p.tripId, p.status, p.source, p.from, p.to].filter(Boolean).length;

export function ReservationsFilters(props: ReservationsFiltersProps) {
	const count = activeCount(props);
	const [open, setOpen] = useState(false);

	// Mobile: panel follows toggle state, auto-opens when filters are active.
	// Desktop: always visible (overridden by lg: classes below).
	const showPanel = open || count > 0;

	return (
		<div className="mb-4">
			{/* Bar */}
			<div className="flex items-center justify-between gap-2">
				<Button
					type="button"
					onClick={() => setOpen((v) => !v)}
					className="lg:hidden"
					variant={"outline"}
				>
					<Tuning2
						weight={open ? "Filled" : "Outline"}
						className="size-3.5 text-muted-foreground"
					/>
					<span className="font-medium">Filters</span>
					{count > 0 && (
						<span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 font-semibold text-[10px] text-background">
							{count}
						</span>
					)}
				</Button>

				{count > 0 && (
					<Button
						variant="ghost"
						size="sm"
						onClick={props.onClear}
						className="h-8 px-2 text-muted-foreground"
					>
						<X className="size-3.5" />
						Clear
					</Button>
				)}
			</div>

			{/* Panel — always open on lg and up */}
			<div
				className={`grid transition-all duration-300 ease-in-out lg:mt-4 lg:grid-rows-[1fr] lg:opacity-100 ${
					showPanel
						? "mt-3 grid-rows-[1fr] opacity-100"
						: "mt-0 grid-rows-[0fr] opacity-0"
				}`}
			>
				<div className="overflow-hidden">
					<div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-3">
						{/* Trip */}
						<div className="col-span-2 space-y-1.5 sm:col-span-3 lg:col-span-1">
							<Label className="font-medium text-[11px] text-muted-foreground uppercase tracking-wider">
								Trip
							</Label>
							<Select
								value={props.tripId ?? "__all__"}
								onValueChange={(v) =>
									props.onTripChange(!v || v === "__all__" ? undefined : v)
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="All trips" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__all__">All trips</SelectItem>
									{props.tripsLoading && (
										<div className="px-2 py-1.5 text-muted-foreground text-sm">
											Loading…
										</div>
									)}
									{props.trips.map((t) => (
										<SelectItem key={t.id} value={t.id}>
											{t.title}
										</SelectItem>
									))}
									{!props.tripsLoading && props.trips.length === 0 && (
										<div className="px-2 py-1.5 text-muted-foreground text-sm">
											No trips
										</div>
									)}
								</SelectContent>
							</Select>
						</div>

						{/* Status */}
						<div className="space-y-1.5">
							<Label className="font-medium text-[11px] text-muted-foreground uppercase tracking-wider">
								Status
							</Label>
							<Select
								value={props.status ?? "__all__"}
								onValueChange={(v) =>
									props.onStatusChange(!v || v === "__all__" ? undefined : v)
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="All statuses" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__all__">All statuses</SelectItem>
									<SelectItem value="PENDING">Pending</SelectItem>
									<SelectItem value="CONFIRMED">Confirmed</SelectItem>
									<SelectItem value="CANCELLED">Cancelled</SelectItem>
									<SelectItem value="REJECTED">Rejected</SelectItem>
								</SelectContent>
							</Select>
						</div>

						{/* Source */}
						<div className="space-y-1.5">
							<Label className="font-medium text-[11px] text-muted-foreground uppercase tracking-wider">
								Created by
							</Label>
							<Select
								value={props.source ?? "__all__"}
								onValueChange={(v) =>
									props.onSourceChange(!v || v === "__all__" ? undefined : v)
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="All sources" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__all__">All</SelectItem>
									<SelectItem value="AGENT">Agent</SelectItem>
									<SelectItem value="SYSTEM">System</SelectItem>
								</SelectContent>
							</Select>
						</div>

						{/* From */}
						<div className="space-y-1.5">
							<Label
								htmlFor="res-filter-from"
								className="font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
							>
								From
							</Label>
							<Input
								id="res-filter-from"
								type="date"
								value={props.from ?? ""}
								onChange={(e) =>
									props.onFromChange(e.target.value || undefined)
								}
							/>
						</div>

						{/* To */}
						<div className="space-y-1.5">
							<Label
								htmlFor="res-filter-to"
								className="font-medium text-[11px] text-muted-foreground uppercase tracking-wider"
							>
								To
							</Label>
							<Input
								id="res-filter-to"
								type="date"
								value={props.to ?? ""}
								onChange={(e) => props.onToChange(e.target.value || undefined)}
							/>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
