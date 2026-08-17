import { defineStepper } from "@/components/ui/stepper";

import type { ITripForm, ITripInitialData } from "../type";
import {
  ClipboardList,
  CalendarClock,
  MapPin,
  Map,
  CalendarDays,
  CircleDollarSign,
  ImagePlay,
  Rocket,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  GeneralInfo,
  CalendarForm,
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
    id: "meeting",
    title: "Meeting & pickup",
    description: "The meeting and pickup points of the trip",
    icon: <MapPin className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <LocationsForm initialData={initialData} type="MEETING_POINT" />
    ),
  },
  {
    id: "locations",
    title: "Locations",
    description:
      "List all the major cities, sites, and attractions that your customers will visit during your experience.",
    icon: <Map className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <LocationsForm initialData={initialData} type="DESTINATION" />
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
                  "border bg-card rounded-2xl overflow-hidden",
                  isActive && "border-primary/30 shadow-xl",
                )}
              >
                {/* ── Full-width clickable header ── */}
                <button
                  type="button"
                  disabled={!initialData?.id}
                  onClick={() => !!initialData?.id && methods.goTo(step.id)}
                  className={[
                    "w-full flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 text-left",
                    "transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60",
                    isActive ? "bg-muted/40" : "",
                  ].join(" ")}
                >
                  {/* Icon */}
                  <span className="text-muted-foreground w-8 sm:w-10 shrink-0 flex items-center justify-center">
                    {step.icon}
                  </span>

                  {/* Title + description */}
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm sm:text-md font-medium leading-snug">
                      {step.title}
                    </span>
                    <span className="hidden sm:block text-sm text-muted-foreground leading-snug truncate">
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
