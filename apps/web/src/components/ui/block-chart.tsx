import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const BLOCK_THRESHOLD = 40;

interface BlockChartProps {
	filled: number;
	total: number;
	height?: string;
	className?: string;
	filledColor?: string;
	emptyColor?: string;
	showDividers?: boolean;
	threshold?: number;
	title?: string;
}

export function BlockChart({
	filled,
	total,
	height = "h-6",
	className = "",
	filledColor = "bg-success",
	emptyColor = "bg-muted",
	showDividers = true,
	threshold = BLOCK_THRESHOLD,
	title,
}: BlockChartProps) {
	const clampedFilled = Math.min(filled, total);
	const remaining = total - clampedFilled;
	const pct = (clampedFilled / total) * 100;

	if (total > threshold) {
		return (
			<div
				className={cn(
					"relative w-full overflow-hidden rounded-sm",
					height,
					className,
				)}
				title={title ?? `${clampedFilled}/${total} filled (${remaining} left)`}
			>
				<div className="absolute inset-0 bg-muted" />
				<div
					className={`absolute inset-y-0 left-0 transition-all duration-500 ${filledColor}`}
					style={{ width: `${pct}%` }}
				/>
				{showDividers && (
					<div
						className="pointer-events-none absolute inset-0"
						style={{
							backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent calc(100% / ${total} - 1px), hsl(var(--border)) calc(100% / ${total} - 1px), hsl(var(--border)) calc(100% / ${total}))`,
						}}
					/>
				)}
			</div>
		);
	}

	return (
		<div
			className={cn("grid w-full gap-0.75", height, className)}
			style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}
			title={title ?? `${clampedFilled}/${total} filled (${remaining} left)`}
		>
			{Array.from({ length: total }).map((_, i) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: <its unique>
					key={i}
					className={cn(
						"h-full rounded-xs transition-colors duration-500",
						i < clampedFilled ? filledColor : emptyColor,
					)}
				/>
			))}
		</div>
	);
}

export function SeatMeta({
	bookedSeats,
	capacity,
}: {
	bookedSeats: number;
	capacity: number;
}) {
	const remaining = Math.max(0, capacity - bookedSeats);

	return (
		<div className="flex flex-col gap-1.5">
			<BlockChart filled={bookedSeats} total={capacity} />
			<span className="text-[11px] text-muted-foreground leading-none tracking-wide">
				<span className="font-medium text-foreground">{bookedSeats}</span>/
				{capacity} spots ·{" "}
				<span className="font-medium text-foreground">{remaining}</span> left
			</span>
		</div>
	);
}

export function BookingStat({
	icon,
	label,
	children,
}: {
	icon: ReactNode;
	label: string;
	children: number;
}) {
	return (
		<div className="flex flex-col items-center justify-center">
			<div className="flex items-center gap-1">
				{icon}
				<span className="font-semibold text-[10px] text-muted-foreground">
					{children}
				</span>
			</div>
			<span className="text-[10px] text-muted-foreground">{label}</span>
		</div>
	);
}
