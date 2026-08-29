interface TripDescriptionSectionProps {
	description: string;
}

export default function TripDescriptionSection({
	description,
}: TripDescriptionSectionProps) {
	if (!description) return null;

	return (
		<section>
			<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
				About this Activity
			</h2>
			<div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed">
				<p className="whitespace-pre-wrap">{description}</p>
			</div>
		</section>
	);
}
