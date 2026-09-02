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
	const pct = (clampedFilled / total) * 100;

	if (total > threshold) {
		return (
			<div
				className={cn(
					"relative w-full overflow-hidden rounded-sm",
					height,
					className,
				)}
				title={title ?? `${clampedFilled}/${total} filled`}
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
			title={title ?? `${clampedFilled}/${total} filled`}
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
