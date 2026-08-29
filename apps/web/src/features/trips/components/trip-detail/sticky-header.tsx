import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { TripCalendar } from "@/features/trips/type";
import { formatCurrency } from "@/lib/utils";

interface TripStickyHeaderProps {
	title: string;
	organizationLogo: string | null;
	startingPrice: number | null;
	nextCalendar?: TripCalendar;
	onBookNow: (calendarId: string) => void;
}

export default function TripStickyHeader({
	title,
	organizationLogo,
	startingPrice,
	nextCalendar,
	onBookNow,
}: TripStickyHeaderProps) {
	return (
		<>
			{/* Mobile Sticky Top Bar (shows on scroll) - simplified, use IntersectionObserver in prod */}
			<div className="sticky top-0 z-40 mb-1 rounded-b-xl border-border/30 border-b bg-background/95 drop-shadow-md backdrop-blur-md lg:hidden">
				<div className="flex h-14 items-center gap-3 px-4">
					<Avatar className="rounded-md">
						<AvatarImage src={organizationLogo ?? ""} alt={title} />
						<AvatarFallback>
							<Link to="/">
								<img src="/ithvir-full-circle.svg" alt="Ithvir logo" />
							</Link>
						</AvatarFallback>
					</Avatar>
					<h2 className="flex-1 truncate font-semibold text-foreground text-sm">
						{title}
					</h2>
				</div>
			</div>
			{/* Desktop Sticky Top Bar */}
			<div className="sticky top-0 z-40 hidden border-border/60 border-b bg-background/95 backdrop-blur-md lg:block">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
					<div className="flex items-center gap-4 overflow-hidden">
						<Avatar className="rounded-md">
							<AvatarImage src={organizationLogo ?? ""} alt={title} />
							<AvatarFallback>
								<Link to="/">
									<img src="/ithvir-full-circle.svg" alt="Ithvir logo" />
								</Link>
							</AvatarFallback>
						</Avatar>
						<h2 className="max-w-md truncate font-semibold text-foreground">
							{title}
						</h2>
					</div>
					<div className="flex items-center gap-3">
						{startingPrice !== null && (
							<div className="text-right">
								<span className="text-muted-foreground text-sm">From</span>
								<span className="ml-1 font-bold text-foreground">
									{formatCurrency({
										amount: startingPrice,
										locale: "fr-DZ",
										currency: "DZD",
									})}
								</span>
							</div>
						)}
						<Button
							size="sm"
							className="rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
							onClick={() => nextCalendar && onBookNow(nextCalendar.id)}
							disabled={!nextCalendar}
						>
							Book Now
						</Button>
					</div>
				</div>
			</div>
		</>
	);
}
