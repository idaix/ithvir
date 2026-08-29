import PointCard from "@/features/landing-page/components/point-card";
import type { TripLocation } from "@/features/trips/type";

interface TripMeetingPointsSectionProps {
	meetingPoints: TripLocation[];
}

export default function TripMeetingPointsSection({
	meetingPoints,
}: TripMeetingPointsSectionProps) {
	if (meetingPoints.length === 0) return null;

	return (
		<section>
			<h2 className="mb-3 font-bold text-lg tracking-tight lg:text-xl">
				Meeting points
			</h2>
			<div className="">
				{meetingPoints
					.sort((a, b) => a.order - b.order)
					.map((loc) => (
						<PointCard key={loc.id} point={loc} />
					))}
			</div>
		</section>
	);
}
