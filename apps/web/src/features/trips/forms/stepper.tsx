import { defineStepper } from "@/components/ui/stepper";
import {
  Step1,
  Step2,
  Step3,
  Step4,
  Step5,
  StepProgram,
  Step7,
  Step8,
  Inclusions,
} from ".";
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
  CheckCheckIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const { Stepper, useStepper } = defineStepper(
  {
    id: "general-info",
    title: "General info",
    description: "Basic information about the trip",
    icon: <ClipboardList className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step1 initialData={initialData} />
    ),
  },
  {
    id: "step2",
    title: "Planning",
    description: "Set your departure dates, duration, and availability",
    icon: <CalendarClock className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step2 initialData={initialData} />
    ),
  },
  {
    id: "step3",
    title: "Meeting & pickup",
    description: "The meeting and pickup points of the trip",
    icon: <MapPin className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step3 initialData={initialData} type="MEETING_POINT" />
    ),
  },
  {
    id: "step4",
    title: "Locations",
    description:
      "List all the major cities, sites, and attractions that your customers will visit during your experience.",
    icon: <Map className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step4 initialData={initialData} type="DESTINATION" />
    ),
  },
  {
    id: "step-program",
    title: "Trip program",
    description: "The daily program of the trip",
    icon: <CalendarDays className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <StepProgram initialData={initialData} />
    ),
  },
  {
    id: "inclusions",
    title: "Inclusions & exclusions",
    description: "What is included and what is not included in the trip",
    icon: <CheckCheckIcon className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Inclusions initialData={initialData} />
    ),
  },
  {
    id: "step5",
    title: "Pricing",
    description: "Set trip price and options",
    icon: <CircleDollarSign className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step5 initialData={initialData} />
    ),
  },
  {
    id: "step6",
    title: "Media",
    description: "Photos and videos for your trip listing",
    icon: <ImagePlay className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step7 initialData={initialData} />
    ),
  },
  {
    id: "step7",
    title: "Publish",
    description: "Review and publish your trip",
    icon: <Rocket className="size-5 sm:size-6" />,
    panel: ({ initialData }: ITripInitialData) => (
      <Step8 initialData={initialData} />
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
