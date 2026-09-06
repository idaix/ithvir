import { Link } from "@tanstack/react-router";
import {
	Card,
	CardContent,
	CardFrame,
	CardFrameAction,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useKpiStripData } from "../hooks/use-kpi-strip-data";
import { useRevenueChartData } from "../hooks/use-revenue-chart-data";

const revenueNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const compactNumber = new Intl.NumberFormat("en", {
	notation: "compact",
	maximumFractionDigits: 1,
});

function PulseHeader({ showDetails = true }: { showDetails?: boolean }) {
	return (
		<CardFrameHeader>
			<CardFrameTitle>Activity pulse</CardFrameTitle>
			{showDetails && (
				<CardFrameAction>
					<Link
						to="/dashboard/detailed"
						className="font-medium text-muted-foreground text-xs hover:text-foreground"
					>
						Details
					</Link>
				</CardFrameAction>
			)}
		</CardFrameHeader>
	);
}

function PulseEmptyState() {
	return (
		<section>
			<CardFrame>
				<PulseHeader showDetails={false} />
				<Card>
					<CardContent className="flex flex-col gap-1 p-4">
						<p className="font-medium text-foreground text-sm">
							No activity yet
						</p>
						<p className="text-muted-foreground text-xs">
							Share your activities to start seeing views and bookings.
						</p>
					</CardContent>
				</Card>
			</CardFrame>
		</section>
	);
}

function PulseSkeleton() {
	return (
		<section className="flex flex-col gap-4 md:flex-row md:items-stretch md:gap-6">
			{/* Revenue block */}
			<div className="flex items-end rounded-xl bg-muted/50 p-4 md:flex-1 md:p-6">
				<div className="flex w-full flex-1 flex-col">
					<Skeleton className="h-2.75 w-24" />
					<div className="mt-2 flex items-baseline gap-2">
						<Skeleton className="h-9 w-32 md:h-12 md:w-44" />
						<Skeleton className="h-4 w-10" />
					</div>
					<Skeleton className="mt-2 h-3 w-36" />
				</div>
			</div>

			{/* Secondary stats */}
			<div className="grid grid-cols-3 divide-x divide-border md:w-80 md:grid-cols-1 md:divide-x-0 md:divide-y md:self-center">
				{[1, 2, 3].map((i) => (
					<div
						key={i}
						className="flex flex-col items-center gap-1 py-1 md:flex-row md:items-center md:justify-between md:px-2 md:py-3"
					>
						<Skeleton className="h-4 w-16" />
						<div className="flex items-center gap-1">
							<Skeleton className="size-1.5 rounded-full" />
							<Skeleton className="h-3 w-14" />
						</div>
					</div>
				))}
			</div>
		</section>
	);
}

function SecondaryStat({
	label,
	value,
	tone,
}: {
	label: string;
	value: string;
	tone: "success" | "warning" | "destructive";
}) {
	const dotClass = {
		success: "bg-success",
		warning: "bg-warning",
		destructive: "bg-destructive",
	}[tone];
	const valueClass = {
		success: "text-success",
		warning: "text-warning",
		destructive: "text-destructive/80",
	}[tone];

	return (
		<div className="flex flex-col items-center gap-1 py-1 md:flex-row md:justify-between md:px-2 md:py-4 md:last:pb-0 md:first:pt-0">
			<span className="order-2 flex items-center gap-1.5 text-[11px] text-muted-foreground md:order-1 md:text-xs">
				<span className={`size-1.5 rounded-full ${dotClass}`} />
				{label}
			</span>
			<span
				className={`order-1 font-semibold text-sm tabular-nums md:order-2 md:text-base ${valueClass}`}
			>
				{value}
			</span>
		</div>
	);
}

export function ActivityPulse() {
	const { breakdown, isLoading: revenueLoading } = useRevenueChartData();
	const { pulse, isLoading: kpiLoading } = useKpiStripData();

	if (revenueLoading || kpiLoading) return <PulseSkeleton />;

	const cancelled = breakdown.cancelled + breakdown.rejected;
	const hasActivity =
		breakdown.confirmed + breakdown.pending + cancelled > 0 ||
		pulse.totalViews > 0 ||
		pulse.totalUniqueVisitors > 0;

	if (!hasActivity) return <PulseEmptyState />;

	return (
		<section className="flex flex-col gap-4 md:flex-row md:items-stretch md:gap-6">
			{/* Revenue block */}
			<div className="flex items-end rounded-xl bg-linear-to-b from-chart-1/15 via-chart-1/6 to-transparent p-4 md:flex-1 md:items-center md:p-6">
				<div className="flex w-full flex-1 flex-col">
					<p className="font-medium text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
						Total revenue
					</p>
					<div className="mt-2 flex items-baseline gap-2">
						<span className="font-semibold text-4xl tabular-nums leading-none tracking-tight md:text-5xl">
							{revenueNumber.format(breakdown.confirmed)}
						</span>
						<span className="font-medium text-muted-foreground text-sm">
							DZD
						</span>
					</div>
					<p className="mt-2 text-muted-foreground text-xs">
						Confirmed · all activities
					</p>
				</div>
			</div>

			{/* Secondary stats */}
			<div className="grid grid-cols-3 divide-x divide-border md:w-80 md:grid-cols-1 md:content-center md:divide-x-0 md:divide-y">
				<SecondaryStat
					label="Confirmed"
					value={compactNumber.format(breakdown.confirmed)}
					tone="success"
				/>
				<SecondaryStat
					label="Pending"
					value={compactNumber.format(breakdown.pending)}
					tone="warning"
				/>
				<SecondaryStat
					label="Canceled"
					value={compactNumber.format(cancelled)}
					tone="destructive"
				/>
			</div>
		</section>
	);
}
