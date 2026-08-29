interface TripIncludedExcludedSectionProps {
	included: string | null;
	excluded: string | null;
}

export default function TripIncludedExcludedSection({
	included,
	excluded,
}: TripIncludedExcludedSectionProps) {
	return (
		<>
			{included && (
				<section>
					<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
						What's included
					</h2>

					<div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
						<p className="whitespace-pre-wrap">{included}</p>
					</div>
				</section>
			)}
			{excluded && (
				<section>
					<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
						What's excluded
					</h2>

					<div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
						<p className="whitespace-pre-wrap">{excluded}</p>
					</div>
				</section>
			)}
		</>
	);
}
