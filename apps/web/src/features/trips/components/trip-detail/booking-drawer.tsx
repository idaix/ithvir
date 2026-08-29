import { Drawer, DrawerPanel, DrawerPopup } from "@/components/ui/drawer";
import BookingWizard from "@/features/booking/booking-wizard";
import type { PublishedTrip } from "@/features/trips/type";
import { useMediaQuery } from "@/hooks/use-media-query";

interface TripBookingDrawerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	trip: PublishedTrip;
	initialCalendarId: string;
}

export default function TripBookingDrawer({
	open,
	onOpenChange,
	trip,
	initialCalendarId,
}: TripBookingDrawerProps) {
	const isDesktop = useMediaQuery("(min-width: 768px)");

	return (
		<Drawer
			open={open}
			onOpenChange={onOpenChange}
			// bottom on mobile, right on desktop — swipeDirection is auto-derived
			position={isDesktop ? "right" : "bottom"}
		>
			{/*
			 * DrawerTrigger is intentionally omitted here because the parent controls
			 * open state externally (onOpenChange from a button elsewhere).
			 * If you need a standalone trigger button, wrap it: <DrawerTrigger asChild>…
			 */}

			<DrawerPopup
				// inset variant only makes sense on desktop (adds spacing around panel)
				variant={isDesktop ? "inset" : "default"}
				showBar={!isDesktop} // drag-handle only on mobile bottom sheet
				showCloseButton // × button always visible
				className={
					isDesktop
						? "flex w-full max-w-md flex-col" // fixed right-panel width on desktop
						: "flex max-h-[92dvh] flex-col" // cap height on mobile
				}
			>
				{/* ── Content — BookingWizard handles its own nested steps ─────────── */}
				<DrawerPanel scrollable scrollFade className="min-h-0 flex-1 p-0">
					{open && (
						<BookingWizard
							trip={trip}
							initialCalendarId={initialCalendarId}
							onClose={() => onOpenChange(false)}
						/>
					)}
				</DrawerPanel>
			</DrawerPopup>
		</Drawer>
	);
}
