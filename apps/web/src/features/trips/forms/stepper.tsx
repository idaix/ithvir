import { defineStepper } from "@/components/ui/stepper";
import { Step1, type ITripForm } from ".";
import StepperAction from "./stepper-action";
import { Spinner } from "@/components/ui/spinner";
import { TruckIcon } from "lucide-react";

const { Stepper, useStepper } = defineStepper(
  {
    id: "trip-title",
    title: "Title",
    description: "Name your trip!",
    icon: "😂",
    panel: ({ initialData }: ITripForm) => <Step1 initialData={initialData} />,
  },
  {
    id: "locs",
    title: "Give it a name",
    description: "Where are we going?",
    icon: <TruckIcon />,
    panel: ({ initialData }: ITripForm) => (
      <div>
        hello <StepperAction />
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
            <Stepper.Step
              key={step.id}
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
          ))}
        </Stepper.Navigation>
      )}
    </Stepper.Provider>
  );
}

export { useStepper };
