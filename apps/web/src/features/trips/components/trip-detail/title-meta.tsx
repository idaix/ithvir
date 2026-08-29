import { Clock, Heart, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import ShareDialog from "@/features/landing-page/components/share-dialog";
import type { TripLocation } from "@/features/trips/type";

interface TripTitleMetaProps {
	title: string;
	organizationName: string;
	destinationLocations: TripLocation[];
	numberOfDays: number;
	maxTravelers: number | null;
	isSaved: boolean;
	onToggleSave: () => void;
}

export default function TripTitleMeta({
	title,
	organizationName,
	destinationLocations,
	numberOfDays,
	maxTravelers,
	isSaved,
	onToggleSave,
}: TripTitleMetaProps) {
	return (
		<section className="px-4 pt-4 pb-2 lg:mx-auto lg:max-w-6xl lg:px-6 lg:pt-6">
			{/* Desktop breadcrumb / actions */}
			<div className="mb-4 hidden items-center justify-between lg:flex">
				<div className="flex items-center gap-2 text-muted-foreground text-sm">
					<span>{organizationName}</span>
					<span className="text-border">/</span>
					<span>{destinationLocations[0]?.location?.city || "Trip"}</span>
				</div>
				<div className="flex items-center gap-2">
					<Button
						variant="ghost"
						size="sm"
						className="gap-2 rounded-full text-foreground hover:bg-muted"
						onClick={onToggleSave}
					>
						<Heart
							className={`h-4 w-4 ${isSaved ? "fill-primary text-primary" : ""}`}
						/>
						<span>{isSaved ? "Saved" : "Save"}</span>
					</Button>
					<ShareDialog title="Share" shareUrl={"x"} />
				</div>
			</div>

			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div className="min-w-0 flex-1">
					<h1 className="mb-3 font-bold text-2xl text-foreground leading-tight tracking-tight lg:text-4xl">
						{title}
					</h1>

					{/* Mobile meta row */}
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground text-sm">
						{numberOfDays > 0 && (
							<div className="flex items-center gap-1.5">
								<Clock className="h-4 w-4 text-primary" />
								<span>{numberOfDays} days</span>
							</div>
						)}
						{destinationLocations.length > 0 && (
							<div className="flex items-center gap-1.5">
								<MapPin className="h-4 w-4 text-primary" />
								<span>
									{destinationLocations
										.map((l) => l.location.city)
										.filter(Boolean)
										.join(" · ")}
								</span>
							</div>
						)}
						{maxTravelers && (
							<div className="flex items-center gap-1.5">
								<Users className="h-4 w-4 text-primary" />
								<span>Max {maxTravelers} travelers</span>
							</div>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
