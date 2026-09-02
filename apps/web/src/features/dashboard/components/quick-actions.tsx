import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QuickActions() {
	return (
		<div className="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="xl"
				className="flex-1"
				render={
					<Link to="/dashboard/trips/create/$tripId" params={{ tripId: "new" }}>
						<PlusIcon className="size-4" /> Create trip
					</Link>
				}
			/>
			<Button
				variant="outline"
				size="xl"
				className="flex-1"
				render={
					<Link to="/dashboard/reservations" search={{ tripId: undefined }}>
						<PlusIcon className="size-4" /> Create reservation
					</Link>
				}
			/>
		</div>
	);
}
