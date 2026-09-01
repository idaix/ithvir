import { TrendingUp } from "lucide-react";
import { Bar, BarChart } from "recharts";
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
import { formatCurrency } from "@/lib/utils";
import type { MonthlyRevenue } from "../business-pulse";

const currencyFormatter = (amount: number) =>
	formatCurrency({ amount, currency: "DZD" });

const chartConfig = {
	revenue: {
		label: "Confirmed revenue",
		color: "var(--chart-1)",
	},
} satisfies ChartConfig;

export function RevenueChart({ data }: { data: MonthlyRevenue[] }) {
	const total = data.reduce((sum, month) => sum + month.revenue, 0);

	return (
		<CardFrame className="gap-0">
			<CardFrameHeader>
				<div className="flex items-center gap-2">
					<TrendingUp className="size-4 text-muted-foreground" />
					<CardFrameTitle>Confirmed revenue</CardFrameTitle>
				</div>
				<CardFrameDescription>
					{currencyFormatter(total)} in the last {data.length} months.
				</CardFrameDescription>
			</CardFrameHeader>
			<Card className="gap-0">
				<CardContent className="pb-0">
					<ChartContainer config={chartConfig} className="h-56">
						<BarChart
							data={data}
							margin={{ left: 0, right: 0, top: 8, bottom: 0 }}
						>
							<ChartTooltip
								cursor={false}
								content={
									<ChartTooltipContent
										nameKey="revenue"
										labelKey="label"
										formatter={(value) => [
											currencyFormatter(Number(value)),
											"Revenue",
										]}
									/>
								}
							/>
							<Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
						</BarChart>
					</ChartContainer>
				</CardContent>
			</Card>
		</CardFrame>
	);
}
