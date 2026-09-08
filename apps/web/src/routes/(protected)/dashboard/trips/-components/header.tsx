import { Link } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";

const Header = ({ length }: { length: number }) => {
	return (
		<div className="mb-6 flex items-center justify-between">
			<p className="text-muted-foreground text-sm">
				{length} trip{length !== 1 ? "s" : ""} created
			</p>

			<Link
				to="/dashboard/trips/create/$tripId"
				params={{ tripId: "new" }}
				className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground text-sm shadow-sm transition-colors duration-200 hover:bg-primary/90"
			>
				<PlusIcon className="size-4" />
				<span className="hidden sm:inline">New trip</span>
				<span className="sm:hidden">New</span>
			</Link>
		</div>
	);
};

export default Header;
