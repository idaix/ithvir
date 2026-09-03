import { TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid } from "recharts";
import {
	Card,
	CardContent,
	CardFrame,
	CardFrameDescription,
	CardFrameHeader,
	CardFrameTitle,
} from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { useRevenueChartData } from "../hooks/use-revenue-chart-data";

const currencyFormatter = (amount: number) =>
	formatCurrency({ amount, currency: "DZD" });

const chartConfig = {
	revenue: {
		label: "Confirmed revenue",
		color: "var(--chart-1)",
	},
} satisfies ChartConfig;

function BreakdownRow({ label, value }: { label: string; value: number }) {
	return (
		<div className="flex flex-col gap-0.5">
			<span className="text-muted-foreground text-xs">{label}</span>
			<span className="font-semibold tabular-nums tracking-tight">
				{currencyFormatter(value)}
			</span>
		</div>
	);
}

function RevenueChartSkeleton() {
	return (
		<CardFrame>
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<Skeleton className="size-4 rounded-sm" />
					<Skeleton className="h-4 w-32" />
				</div>
				<CardFrameDescription>
					<Skeleton className="h-4 w-48" />
				</CardFrameDescription>
			</CardFrameHeader>
			<Card>
				<CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
					<div className="grid grid-cols-3 gap-2">
						<div className="flex flex-col gap-0.5">
							<Skeleton className="h-3 w-12" />
							<Skeleton className="h-4 w-20" />
						</div>
						<div className="flex flex-col gap-0.5">
							<Skeleton className="h-3 w-12" />
							<Skeleton className="h-4 w-16" />
						</div>
						<div className="flex flex-col gap-0.5">
							<Skeleton className="h-3 w-16" />
							<Skeleton className="h-4 w-20" />
						</div>
					</div>
					<Skeleton className="mt-4 h-56 w-full rounded-lg" />
				</CardContent>
			</Card>
		</CardFrame>
	);
}

export function RevenueChart() {
	const { monthlyRevenue: data, breakdown, isLoading } = useRevenueChartData();
	if (isLoading) return <RevenueChartSkeleton />;
	const total = data.reduce((sum, month) => sum + month.revenue, 0);
	const cancelled = breakdown.cancelled + breakdown.rejected;

	return (
		<CardFrame>
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<TrendingUp className="size-4 text-muted-foreground" />
					<CardFrameTitle>Confirmed revenue</CardFrameTitle>
				</div>
				<CardFrameDescription>
					{currencyFormatter(total)} in the last {data.length} months.
				</CardFrameDescription>
			</CardFrameHeader>

			<Card>
				<CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
					<div className="grid grid-cols-3 gap-2">
						<BreakdownRow label="Booked" value={breakdown.confirmed} />
						<BreakdownRow label="Pending" value={breakdown.pending} />
						<BreakdownRow label="Cancelled" value={cancelled} />
					</div>
					<ChartContainer config={chartConfig} className="h-56 w-full">
						<AreaChart
							data={data}
							margin={{ left: 12, right: 12, top: 8, bottom: 5 }}
						>
							<defs>
								<linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
									<stop
										offset="5%"
										stopColor="var(--color-revenue)"
										stopOpacity={0.8}
									/>
									<stop
										offset="95%"
										stopColor="var(--color-revenue)"
										stopOpacity={0.1}
									/>
								</linearGradient>
							</defs>
							<CartesianGrid vertical={false} />
							<ChartTooltip
								cursor={false}
								content={
									<ChartTooltipContent
										formatter={(value) => currencyFormatter(Number(value))}
										indicator="dot"
									/>
								}
							/>
							<Area
								dataKey="revenue"
								type="linear"
								fill="url(#fillRevenue)"
								stroke="var(--color-revenue)"
							/>
						</AreaChart>
					</ChartContainer>
				</CardContent>
			</Card>
		</CardFrame>
	);
}
