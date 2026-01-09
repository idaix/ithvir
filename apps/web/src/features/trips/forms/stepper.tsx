import { defineStepper } from "@/components/ui/stepper";
import { Step1, type ITripForm } from ".";
import StepperAction from "./stepper-action";
import { Spinner } from "@/components/ui/spinner";
import { PinIcon, TruckIcon } from "lucide-react";

const { Stepper, useStepper } = defineStepper(
  {
    id: "trip-title",
    title: "Title",
    description: "Name your trip!",
    icon: "📝",
    panel: ({ initialData }: ITripForm) => <Step1 initialData={initialData} />,
  },
  {
    id: "step2",
    title: "Places & Duration",
    description: "Where are we going?",
    icon: "⏳",
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 2 form <StepperAction />
      </div>
    ),
  },
  {
    id: "step3",
    title: "Meeting & pickup",
    description: "Where are we going?",
    icon: "📍",
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 3 form <StepperAction />
      </div>
    ),
  },
  {
    id: "step4",
    title: " Tour details",
    description: "Where are we going?",
    icon: "🗺️",
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 4 form <StepperAction />
      </div>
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
    panel: ({ initialData }: ITripForm) => (
      <div>
        Step 7 form <StepperAction />
      </div>
    ),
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
  }
);

export function TripFormStepper({ initialData }: ITripForm) {
  return (
    <Stepper.Provider variant="vertical" tracking>
      {({ methods }) => (
        <Stepper.Navigation>
          {methods.all.map((step) => (
            <div
              key={step.id}
              className="border bg-accent/30 lg:p-3 rounded-md"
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
