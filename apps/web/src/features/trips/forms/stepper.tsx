import {
	CalendarClock,
	CalendarDays,
	CircleDollarSign,
	ClipboardList,
	ImagePlay,
	Map,
	MapPin,
	Rocket,
} from "lucide-react";
import { defineStepper } from "@/components/ui/stepper";
import { cn } from "@/lib/utils";
import type { ITripForm, ITripInitialData } from "../type";
import {
	CalendarForm,
	GeneralInfo,
	LocationsForm,
	MediaForm,
	PricingForm,
	ProgramForm,
	PublishForm,
} from ".";

const { Stepper, useStepper } = defineStepper(
	{
		id: "general-info",
		title: "General info",
		description: "Basic information about the trip",
		icon: <ClipboardList className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<GeneralInfo initialData={initialData} />
		),
	},
	{
		id: "media",
		title: "Add photos to showcase your listing",
		description:
			"Photos help customers visualize what you offer and decide more easily. Make sure to include clear, relevant, and representative images.",
		icon: <ImagePlay className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<MediaForm initialData={initialData} />
		),
	},
	{
		id: "planning",
		title: "Whene?",
		description: "Set your schedule and availability",
		icon: <CalendarClock className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<CalendarForm initialData={initialData} />
		),
	},
	{
		id: "locations",
		title: "Set the location of your activity",
		description:
			"List all the major cities, sites, and attractions that your customers will visit during your experience.",
		icon: <Map className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<LocationsForm initialData={initialData} />
		),
	},
	{
		id: "step5",
		title: "Trip program",
		description: "The daily program of the trip",
		icon: <CalendarDays className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<ProgramForm initialData={initialData} />
		),
	},
	{
		id: "pricing",
		title: "Pricing",
		description: "Set trip price and options",
		icon: <CircleDollarSign className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<PricingForm initialData={initialData} />
		),
	},
	{
		id: "publish",
		title: "Publish",
		description: "Review and publish your trip",
		icon: <Rocket className="size-5 sm:size-6" />,
		panel: ({ initialData }: ITripInitialData) => (
			<PublishForm initialData={initialData} />
		),
	},
);

export function TripFormStepper({ initialData }: ITripForm) {
	return (
		<Stepper.Provider variant="vertical" tracking>
			{({ methods }) => (
				<div className="flex flex-col gap-2 sm:gap-4">
					{methods.all.map((step) => {
						const isActive = methods.current.id === step.id;

						return (
							<div
								key={step.id}
								className={cn(
									"overflow-hidden rounded-2xl border bg-card",
									isActive && "border-primary/30 shadow-xl",
								)}
							>
								{/* ── Full-width clickable header ── */}
								<button
									type="button"
									disabled={!initialData?.id}
									onClick={() => !!initialData?.id && methods.goTo(step.id)}
									className={[
										"flex w-full items-center gap-2 p-2.5 text-left sm:gap-3 sm:p-3",
										"transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60",
										isActive ? "bg-muted/40" : "",
									].join(" ")}
								>
									{/* Icon */}
									<span className="flex w-8 shrink-0 items-center justify-center text-muted-foreground sm:w-10">
										{step.icon}
									</span>

									{/* Title + description */}
									<div className="flex min-w-0 flex-col">
										<span className="font-medium text-sm leading-snug sm:text-md">
											{step.title}
										</span>
										<span className="hidden truncate text-muted-foreground text-sm leading-snug sm:block">
											{step.description}
										</span>
									</div>
								</button>

								{/* ── Panel content ── */}
								{initialData && (
									<>
										{isActive && (
											<div className="p-3 pl-4 sm:pl-14">
												<Stepper.Panel>
													{step.panel({ initialData })}
												</Stepper.Panel>
											</div>
										)}
									</>
								)}
							</div>
						);
					})}
				</div>
			)}
		</Stepper.Provider>
	);
}

export { useStepper };
