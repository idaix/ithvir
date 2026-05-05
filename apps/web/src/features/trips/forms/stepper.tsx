import { defineStepper } from "@/components/ui/stepper";
import { Step1, Step2, Step3, Step4, Step5, StepProgram, Step7 } from ".";
import StepperAction from "./stepper-action";
import type { ITripForm } from "../type";

const { Stepper, useStepper } = defineStepper(
  {
    id: "general-info",
    title: "General info",
    description: "Basic information about the trip",
    icon: "📋",
    panel: ({ initialData }: ITripForm) => <Step1 initialData={initialData} />,
  },
  {
    id: "step2",
    title: "Planning",
    description: "Set your departure dates, duration, and availability",
    icon: "⏳",
    panel: ({ initialData }: ITripForm) => <Step2 initialData={initialData} />,
  },
  {
    id: "step3",
    title: "Meeting & pickup",
    description: "The meeting and pickup points of the trip",
    icon: "📍",
    panel: ({ initialData }: ITripForm) => (
      <Step3 initialData={initialData} type="MEETING_POINT" />
    ),
  },
  {
    id: "step4",
    title: "Locations",
    description:
      "List all the major cities, sites, and attractions that your customers will visit during your experience. Add as many relevant locations as possible.",
    icon: "🗺️",
    panel: ({ initialData }: ITripForm) => (
      <Step4 initialData={initialData} type="DESTINATION" />
    ),
  },
  {
    id: "step-program",
    title: "Trip program",
    description: "The daily program of the trip",
    icon: "📅",
    panel: ({ initialData }: ITripForm) => (
      <StepProgram initialData={initialData} />
    ),
  },
  {
    id: "step5",
    title: "Pricing",
    description: "Set trip price and options",
    icon: "🤑",
    panel: ({ initialData }: ITripForm) => <Step5 initialData={initialData} />,
  },
  {
    id: "step6",
    title: "Media",
    description: "Where are we going?",
    icon: "📸",
    panel: ({ initialData }: ITripForm) => <Step7 initialData={initialData} />,
  },
  {
    id: "step7",
    title: "Publish",
    description: "Where are we going?",
    icon: "🚀",
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 8 form <StepperAction />
      </div>
    ),
  },
);

export function TripFormStepper({ initialData }: ITripForm) {
  return (
    <Stepper.Provider variant="vertical" tracking>
      {({ methods }) => (
        <Stepper.Navigation>
          {methods.all.map((step) => (
            <div
              key={step.id}
              className="border bg-linear-to-br from-card to-card p-3 rounded-2xl"
            >
              <Stepper.Step
                of={step.id}
                // disabled={!initialData?.id}
                onClick={() => !!initialData?.id && methods.goTo(step.id)}
                icon={step.icon}
              >
                <Stepper.Title>{step.title}</Stepper.Title>
                <Stepper.Description>{step.description}</Stepper.Description>
                {methods.when(step.id, () => (
                  <Stepper.Panel>{step.panel({ initialData })}</Stepper.Panel>
                ))}
              </Stepper.Step>
            </div>
          ))}
        </Stepper.Navigation>
      )}
    </Stepper.Provider>
  );
}

export { useStepper };
