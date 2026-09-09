import { Link } from "@tanstack/react-router";
import { format, isToday, isYesterday } from "date-fns";
import { AlertTriangle, ChevronDown, Mail, Phone } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { formatPhoneNumberIntl } from "react-phone-number-input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardFrame, CardPanel } from "@/components/ui/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { getActivityRestrictionReason } from "./columns";
import { type Reservation, STATUS_COLORS, STATUS_LABELS } from "./types";

export interface ReservationCallbacks {
	onView: (reservation: Reservation) => void;
	onConfirm: (reservation: Reservation) => void;
	onCancel: (reservation: Reservation) => void;
}

interface ReservationsListProps {
	reservations: Reservation[];
	isLoading?: boolean;
	hasNextPage?: boolean;
	isFetchingNextPage?: boolean;
	onLoadMore?: () => void;
	callbacks: ReservationCallbacks;
}

export function ReservationsList({
	reservations,
	isLoading,
	hasNextPage,
	isFetchingNextPage,
	onLoadMore,
	callbacks,
}: ReservationsListProps) {
	if (isLoading) return <ReservationsListSkeleton />;

	return (
		<>
			<div className="hidden md:block">
				<ReservationsListDesktop
					reservations={reservations}
					hasNextPage={hasNextPage}
					isFetchingNextPage={isFetchingNextPage}
					onLoadMore={onLoadMore}
					callbacks={callbacks}
				/>
			</div>
			<div className="md:hidden">
				<ReservationsListMobile
					reservations={reservations}
					hasNextPage={hasNextPage}
					isFetchingNextPage={isFetchingNextPage}
					onLoadMore={onLoadMore}
					callbacks={callbacks}
				/>
			</div>
		</>
	);
}

export function ReservationsListDesktop({
	reservations,
	hasNextPage,
	isFetchingNextPage,
	onLoadMore,
	callbacks,
}: Omit<ReservationsListProps, "isLoading">) {
	return (
		<ReservationsListFrame
			reservations={reservations}
			hasNextPage={hasNextPage}
			isFetchingNextPage={isFetchingNextPage}
			onLoadMore={onLoadMore}
		>
			{(reservation) => (
				<ReservationRowDesktop
					reservation={reservation}
					callbacks={callbacks}
				/>
			)}
		</ReservationsListFrame>
	);
}

export function ReservationsListMobile({
	reservations,
	hasNextPage,
	isFetchingNextPage,
	onLoadMore,
	callbacks,
}: Omit<ReservationsListProps, "isLoading">) {
	return (
		<ReservationsListFrame
			reservations={reservations}
			hasNextPage={hasNextPage}
			isFetchingNextPage={isFetchingNextPage}
			onLoadMore={onLoadMore}
		>
			{(reservation) => (
				<ReservationRowMobile reservation={reservation} callbacks={callbacks} />
			)}
		</ReservationsListFrame>
	);
}

function ReservationsListFrame({
	reservations,
	hasNextPage,
	isFetchingNextPage,
	onLoadMore,
	children,
}: {
	reservations: Reservation[];
	hasNextPage?: boolean;
	isFetchingNextPage?: boolean;
	onLoadMore?: () => void;
	children: (reservation: Reservation) => ReactNode;
}) {
	return (
		<CardFrame className="gap-0">
			<Card className="gap-0">
				<CardPanel className="p-0">
					{reservations.length === 0 ? (
						<p className="p-6 text-center text-muted-foreground text-sm">
							No reservations yet. Share your trips to start receiving requests.
						</p>
					) : (
						<ul className="divide-y">
							{reservations.map((reservation) => (
								<li key={reservation.id}>{children(reservation)}</li>
							))}
						</ul>
					)}

					{isFetchingNextPage && <ReservationsListNextPageLoader />}
					{hasNextPage && onLoadMore && (
						<ReservationsListSentinel
							onLoadMore={onLoadMore}
							disabled={!!isFetchingNextPage}
						/>
					)}
				</CardPanel>
			</Card>
		</CardFrame>
	);
}

function ReservationsListSentinel({
	onLoadMore,
	disabled,
}: {
	onLoadMore: () => void;
	disabled: boolean;
}) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const sentinel = ref.current;
		if (!sentinel || disabled) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0]?.isIntersecting) onLoadMore();
			},
			{ rootMargin: "200px 0px", threshold: 0 },
		);

		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [disabled, onLoadMore]);

	return <div ref={ref} aria-hidden="true" className="h-px" />;
}

function ReservationsListSkeletonRows() {
	return (
		<>
			{[1, 2, 3].map((i) => (
				<li key={i} className="flex items-center gap-3 px-4 py-3">
					<Skeleton className="size-10 shrink-0 rounded-full" />
					<div className="min-w-0 flex-1 space-y-1.5">
						<Skeleton className="h-4 w-28" />
						<Skeleton className="h-3 w-36" />
						<Skeleton className="h-3 w-20" />
					</div>
					<div className="flex shrink-0 flex-col items-end gap-1.5">
						<Skeleton className="h-5 w-16 rounded-full" />
						<Skeleton className="h-3 w-14" />
					</div>
				</li>
			))}
		</>
	);
}

function ReservationsListNextPageLoader() {
	return (
		<ul className="divide-y">
			<ReservationsListSkeletonRows />
		</ul>
	);
}

function ReservationRowDesktop({
	reservation,
	callbacks,
}: {
	reservation: Reservation;
	callbacks: ReservationCallbacks;
}) {
	const { trip } = reservation.calendar;
	const restrictionReason = getActivityRestrictionReason(reservation);
	const isRestricted = restrictionReason !== null;

	return (
		<div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/50">
			<ReservationAvatar reservation={reservation} />

			<div className="min-w-0 flex-1">
				<p className="truncate font-medium text-sm">{reservation.fullName}</p>
				<p className="truncate text-muted-foreground text-xs">{trip.title}</p>
				<p className="text-[11px] text-muted-foreground">
					{reservation.totalParticipants} seat
					{reservation.totalParticipants !== 1 ? "s" : ""} ·{" "}
					{formatBookingDate(reservation.createdAt)}
				</p>
			</div>

			<ReservationStatusBadge status={reservation.status} />

			<span className="shrink-0 font-medium text-sm tabular-nums">
				{formatCurrency({
					amount: Number(reservation.totalAmount),
					locale: "ar-DZ",
					currency: "DZD",
				})}
			</span>

			<div className="flex shrink-0 items-center gap-1.5">
				<Button
					variant="outline"
					size="sm"
					onClick={() => callbacks.onView(reservation)}
				>
					View Details
				</Button>
				<Button
					variant="success"
					size="sm"
					onClick={() => callbacks.onConfirm(reservation)}
					disabled={reservation.status === "CONFIRMED" || isRestricted}
					title={isRestricted ? restrictionReason : undefined}
				>
					Confirm
				</Button>
				<Button
					variant="destructive-outline"
					size="sm"
					onClick={() => callbacks.onCancel(reservation)}
					disabled={reservation.status === "CANCELLED" || isRestricted}
					title={isRestricted ? restrictionReason : undefined}
				>
					Cancel
				</Button>
			</div>
		</div>
	);
}

function ReservationRowMobile({
	reservation,
	callbacks,
}: {
	reservation: Reservation;
	callbacks: ReservationCallbacks;
}) {
	const { trip } = reservation.calendar;
	const restrictionReason = getActivityRestrictionReason(reservation);
	const isRestricted = restrictionReason !== null;

	return (
		<Collapsible>
			<CollapsibleTrigger
				render={
					<button
						type="button"
						className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-panel-open:*:data-[slot=collapsible-indicator]:rotate-180"
					>
						<ReservationAvatar reservation={reservation} />

						<div className="min-w-0 flex-1">
							<p className="truncate font-medium text-sm">
								{reservation.fullName}
							</p>
							<p className="truncate text-muted-foreground text-xs">
								{trip.title}
							</p>
							<p className="text-[11px] text-muted-foreground">
								{reservation.totalParticipants} seat
								{reservation.totalParticipants !== 1 ? "s" : ""} ·{" "}
								{formatBookingDate(reservation.createdAt)}
							</p>
						</div>

						<div className="flex shrink-0 flex-col items-end gap-1">
							<ReservationStatusBadge status={reservation.status} />
							<div className="flex items-center gap-0.5">
								<span className="text-muted-foreground text-xs tabular-nums">
									{formatCurrency({
										amount: Number(reservation.totalAmount),
										locale: "ar-DZ",
										currency: "DZD",
									})}
								</span>
								<ChevronDown
									data-slot="collapsible-indicator"
									className="pointer-events-none size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-in-out"
								/>
							</div>
						</div>
					</button>
				}
			/>

			<CollapsibleContent>
				<div className="space-y-3 border-t px-4 py-3">
					{isRestricted && (
						<div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400">
							<AlertTriangle className="mt-0.5 size-4 shrink-0" />
							<p className="font-medium text-xs">
								Actions unavailable: {restrictionReason}
							</p>
						</div>
					)}

					<dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
						<Detail label="Trip">
							<Link
								to="/$providerId/$productId"
								params={{
									providerId: reservation.calendar.trip.organization.slug,
									productId: reservation.calendar.trip.slug,
								}}
								className="line-clamp-1 font-medium underline-offset-4 hover:underline"
							>
								{trip.title}
							</Link>
						</Detail>
						<Detail label="Status">
							<span className="inline-flex items-center gap-1.5 font-medium">
								<span
									aria-hidden="true"
									className={`size-1.5 shrink-0 rounded-full ${STATUS_COLORS[reservation.status]}`}
								/>
								{STATUS_LABELS[reservation.status]}
							</span>
						</Detail>
						<Detail label="Email">
							<span className="block truncate text-xs">
								{reservation.email || "—"}
							</span>
							{reservation.email && (
								<a href={`mailto:${reservation.email}`} aria-label="Send email">
									<Button variant="outline" size="icon-xs">
										<Mail className="size-3" />
									</Button>
								</a>
							)}
						</Detail>
						<Detail label="Phone">
							<span className="block truncate text-xs">
								{formatPhoneNumberIntl(reservation.phone) || "—"}
							</span>
							{reservation.phone && (
								<a href={`tel:${reservation.phone}`} aria-label="Call">
									<Button variant="outline" size="icon-xs">
										<Phone className="size-3" />
									</Button>
								</a>
							)}
						</Detail>
						<Detail label="Participants">
							<span className="font-medium">
								{reservation.totalParticipants}
							</span>
						</Detail>
						<Detail label="Total Amount">
							<span className="font-medium">
								{formatCurrency({
									amount: Number(reservation.totalAmount),
									locale: "ar-DZ",
									currency: "DZD",
								})}
							</span>
						</Detail>
					</dl>

					<div className="space-y-2 pt-1">
						<div className="flex gap-2">
							<Button
								variant="destructive-outline"
								size="sm"
								className="flex-1"
								onClick={() => callbacks.onCancel(reservation)}
								disabled={reservation.status === "CANCELLED" || isRestricted}
							>
								Cancel Reservation
							</Button>
							<Button
								variant="success"
								size="sm"
								className="flex-1"
								onClick={() => callbacks.onConfirm(reservation)}
								disabled={reservation.status === "CONFIRMED" || isRestricted}
							>
								Confirm Reservation
							</Button>
						</div>
						<Button
							variant="outline"
							size="sm"
							className="w-full"
							onClick={() => callbacks.onView(reservation)}
						>
							View Details
						</Button>
					</div>
				</div>
			</CollapsibleContent>
		</Collapsible>
	);
}

function ReservationAvatar({ reservation }: { reservation: Reservation }) {
	const thumbnail = reservation.calendar.trip.medias[0]?.url;
	const initials = reservation.fullName
		.split(" ")
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();

	return (
		<Avatar className="size-10 shrink-0 rounded-lg">
			<AvatarImage src={thumbnail} alt="" />
			<AvatarFallback className="rounded-lg text-xs">{initials}</AvatarFallback>
		</Avatar>
	);
}

function ReservationStatusBadge({ status }: { status: Reservation["status"] }) {
	return (
		<Badge variant="outline" className="gap-1.5">
			<span
				aria-hidden="true"
				className={`size-1.5 rounded-full ${STATUS_COLORS[status]}`}
			/>
			<span className="font-medium text-xs">{STATUS_LABELS[status]}</span>
		</Badge>
	);
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="min-w-0">
			<dt className="mb-1 font-semibold text-[10px] text-muted-foreground uppercase tracking-[0.32px]">
				{label}
			</dt>
			<dd className="min-w-0 space-y-1">{children}</dd>
		</div>
	);
}

function formatBookingDate(date: string | Date) {
	const d = new Date(date);
	if (isToday(d)) return "Today";
	if (isYesterday(d)) return "Yesterday";
	return format(d, "MMM d");
}

export function ReservationsListSkeleton() {
	return (
		<CardFrame className="gap-0">
			<Card className="gap-0">
				<CardPanel className="p-0">
					<ul className="divide-y">
						<ReservationsListSkeletonRows />
					</ul>
				</CardPanel>
			</Card>
		</CardFrame>
	);
}
