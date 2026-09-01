import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QuickActions() {
	return (
		<div className="grid grid-cols-2 gap-1">
			<Button
				variant="outline"
				size="xl"
				render={
					<Link to="/dashboard/trips/create/$tripId" params={{ tripId: "new" }}>
						<PlusIcon className="size-4" /> Create trip
					</Link>
				}
			/>
			<Button
				variant="outline"
				size="xl"
				render={
					<Link to="/dashboard/reservations" search={{ tripId: undefined }}>
						<PlusIcon className="size-4" /> Create reservation
					</Link>
				}
			/>
		</div>
	);
}
