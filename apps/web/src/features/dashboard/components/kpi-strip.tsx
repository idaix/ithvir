import { Clock3, Eye, Users, Wallet } from "lucide-react";
import { Area, AreaChart } from "recharts";
import {
	Card,
	CardFrame,
	CardFrameHeader,
	CardFrameTitle,
	CardPanel,
} from "@/components/ui/card";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { useKpiStripData } from "../hooks/use-kpi-strip-data";

const currencyFormatter = (amount: number) =>
	formatCurrency({ amount, currency: "DZD" });

function KpiStat({
	icon,
	label,
	value,
	hint,
	sparkline,
}: {
	icon: React.ReactNode;
	label: string;
	value: React.ReactNode;
	hint?: React.ReactNode;
	sparkline?: {
		id: string;
		data: { month: string; value: number }[];
		color: string;
	};
}) {
	return (
		<CardFrame>
			<CardFrameHeader>
				<CardFrameTitle>
					<div className="flex items-center gap-1.5 text-muted-foreground">
						{icon}
						<span className="font-medium text-xs">{label}</span>
					</div>
				</CardFrameTitle>
			</CardFrameHeader>
			<Card>
				<CardPanel className="flex items-end">
					<div className="flex w-full flex-1 flex-col gap-1">
						<div className="font-semibold text-2xl tabular-nums tracking-tight">
							{value}
						</div>
						{hint && (
							<div className="mt-0.5 text-muted-foreground text-xs">{hint}</div>
						)}
					</div>
					{sparkline && sparkline.data.length > 0 && (
						<div className="mt-1 h-8">
							<ChartContainer
								config={
									{
										[sparkline.id]: { color: sparkline.color },
									} satisfies ChartConfig
								}
								className="h-full"
							>
								<AreaChart
									data={sparkline.data}
									margin={{ top: 2, right: 0, left: 0, bottom: 8 }}
								>
									<defs>
										<linearGradient
											id={`spark-${sparkline.id}`}
											x1="0"
											y1="0"
											x2="0"
											y2="1"
										>
											<stop
												offset="5%"
												stopColor={sparkline.color}
												stopOpacity={0.3}
											/>
											<stop
												offset="95%"
												stopColor={sparkline.color}
												stopOpacity={0.05}
											/>
										</linearGradient>
									</defs>
									<Area
										dataKey="value"
										type="monotone"
										fill={`url(#spark-${sparkline.id})`}
										stroke={sparkline.color}
										strokeWidth={1.5}
									/>
								</AreaChart>
							</ChartContainer>
						</div>
					)}
				</CardPanel>
			</Card>
		</CardFrame>
	);
}

function KpiSkeleton() {
	return (
		<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
			{["s1", "s2", "s3", "s4"].map((id) => (
				<CardFrame key={id}>
					<CardFrameHeader>
						<CardFrameTitle>
							<div className="flex items-center gap-1.5">
								<Skeleton className="size-3.5 rounded-sm" />
								<Skeleton className="h-3 w-16" />
							</div>
						</CardFrameTitle>
					</CardFrameHeader>
					<Card>
						<CardPanel className="flex items-end">
							<div className="flex w-full flex-1 flex-col gap-1">
								<Skeleton className="h-7 w-28" />
								<Skeleton className="mt-0.5 h-3 w-16" />
							</div>
							{(id === "s2" || id === "s4") && (
								<Skeleton className="h-8 w-16 rounded-sm" />
							)}
						</CardPanel>
					</Card>
				</CardFrame>
			))}
		</div>
	);
}

export function KpiStrip() {
	const { pulse, monthlyBookings, monthlyViews, isLoading } = useKpiStripData();
	if (isLoading) return <KpiSkeleton />;
	const remainingSeats = Math.max(
		0,
		pulse.totalCapacity - pulse.totalSeatsBooked,
	);

	const bookingSparkline = monthlyBookings?.map((m) => ({
		month: m.month,
		value: m.count,
	}));
	const viewSparkline = monthlyViews?.map((m) => ({
		month: m.month,
		value: m.count,
	}));

	return (
		<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
			<KpiStat
				icon={<Wallet className="size-3.5" />}
				label="Confirmed revenue"
				value={currencyFormatter(pulse.totalConfirmedRevenue)}
				hint="Across all trips"
			/>
			<KpiStat
				icon={<Clock3 className="size-3.5" />}
				label="Pending bookings"
				value={pulse.totalPendingBookings}
				hint="Awaiting"
				sparkline={
					bookingSparkline && bookingSparkline.length > 0
						? {
								id: "bookings",
								data: bookingSparkline,
								color: "var(--chart-2)",
							}
						: undefined
				}
			/>
			<KpiStat
				icon={<Users className="size-3.5" />}
				label="Seats"
				value={`${pulse.totalSeatsBooked} / ${pulse.totalCapacity}`}
				hint={`${remainingSeats} available`}
			/>
			<KpiStat
				icon={<Eye className="size-3.5" />}
				label="Views"
				value={pulse.totalViews}
				hint={`${pulse.totalUniqueVisitors} unique`}
				sparkline={
					viewSparkline && viewSparkline.length > 0
						? { id: "views", data: viewSparkline, color: "var(--chart-1)" }
						: undefined
				}
			/>
		</div>
	);
}
