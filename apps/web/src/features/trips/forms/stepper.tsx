import { defineStepper } from "@/components/ui/stepper";
import { Step1, Step2, Step3, Step4, Step7 } from ".";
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
    title: "Places & Duration",
    description: "Where are we going?",
    icon: "⏳",
    panel: ({ initialData }: ITripForm) => <Step2 initialData={initialData} />,
  },
  {
    id: "step3",
    title: "Meeting & pickup",
    description: "Where are we going?",
    icon: "📍",
    panel: ({ initialData }: ITripForm) => (
      <Step3 initialData={initialData} type="MEETING_POINT" />
    ),
  },
  {
    id: "step4",
    title: "Tour details",
    description: "Where are we going?",
    icon: "🗺️",
    panel: ({ initialData }: ITripForm) => (
      <Step4 initialData={initialData} type="DESTINATION" />
    ),
  },
  {
    id: "step5",
    title: "Description",
    description: "Where are we going?",
    icon: "🖋️",
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 5 form <StepperAction />
      </div>
    ),
  },
  {
    id: "step6",
    title: "Pricing",
    description: "Where are we going?",
    icon: "🤑",
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 6 form <StepperAction />
      </div>
    ),
  },
  {
    id: "step7",
    title: "Media",
    description: "Where are we going?",
    icon: "📸",
    panel: ({ initialData }: ITripForm) => <Step7 initialData={initialData} />,
  },
  {
    id: "step8",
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
