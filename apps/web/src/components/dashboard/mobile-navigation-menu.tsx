import { Link } from "@tanstack/react-router";
import { AddCircle, Home, Menu, Ticket3, Wallpaper } from "reicon-react";
import { useSidebar } from "@/components/ui/sidebar";

export default function MobileBottomNav() {
	const { toggleSidebar } = useSidebar();

	return (
		<nav className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t bg-card pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
			<div className="flex h-14 items-center justify-around px-1">
				{/* 1. Home */}
				<Link
					to="/dashboard"
					activeOptions={{ exact: true }}
					activeProps={{ className: "text-foreground font-semibold" }}
					inactiveProps={{
						className: "text-muted-foreground/60 hover:text-foreground",
					}}
					className="flex flex-1 select-none flex-col items-center justify-center gap-1 text-[10px] tracking-tight transition-all duration-150 active:scale-90"
				>
					{({ isActive }) => (
						<>
							<Home
								className="h-5 w-5 stroke-[1.75]"
								weight={isActive ? "Filled" : "Outline"}
							/>
							<span>Home</span>
						</>
					)}
				</Link>

				{/* 2. My Trips */}
				<Link
					to="/dashboard/trips"
					activeProps={{ className: "text-foreground font-semibold" }}
					inactiveProps={{
						className: "text-muted-foreground/60 hover:text-foreground",
					}}
					className="flex flex-1 select-none flex-col items-center justify-center gap-1 text-[10px] tracking-tight transition-all duration-150 active:scale-90"
				>
					{({ isActive }) => (
						<>
							<Wallpaper
								className="h-5 w-5 stroke-[1.75]"
								weight={isActive ? "Filled" : "Outline"}
							/>
							<span>Trips</span>
						</>
					)}
				</Link>

				{/* 3. Create Trip (Center Action Button) */}
				<Link
					to="/dashboard/trips/create/$tripId"
					params={{ tripId: "new" }}
					activeProps={{ className: "text-primary font-semibold" }}
					inactiveProps={{ className: "text-primary/80 hover:text-primary" }}
					className="flex flex-1 select-none flex-col items-center justify-center gap-1 text-[10px] tracking-tight transition-all duration-150 active:scale-90"
				>
					{({ isActive }) => (
						<>
							<AddCircle
								className="h-5 w-5 stroke-[1.75]"
								weight={isActive ? "Filled" : "Outline"}
							/>
							<span>Add Trip</span>
						</>
					)}
				</Link>

				{/* 4. Reservations */}
				<Link
					to="/dashboard/reservations"
					search={{ tripId: undefined }}
					activeProps={{ className: "text-foreground font-semibold" }}
					inactiveProps={{
						className: "text-muted-foreground/60 hover:text-foreground",
					}}
					className="flex flex-1 select-none flex-col items-center justify-center gap-1 text-[10px] tracking-tight transition-all duration-150 active:scale-90"
				>
					{({ isActive }) => (
						<>
							<Ticket3
								className="h-5 w-5 stroke-[1.75]"
								weight={isActive ? "Filled" : "Outline"}
							/>
							<span>Reservations</span>
						</>
					)}
				</Link>

				{/* 5. Menu (Opens Sidebar) */}
				<button
					type="button"
					onClick={toggleSidebar}
					className="flex flex-1 select-none flex-col items-center justify-center gap-1 text-[10px] text-muted-foreground/60 tracking-tight transition-all duration-150 hover:text-foreground active:scale-90"
				>
					<Menu className="h-5 w-5 stroke-[1.75]" weight="Outline" />
					<span>Menu</span>
				</button>
			</div>
		</nav>
	);
}
