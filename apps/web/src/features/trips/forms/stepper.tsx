import { defineStepper } from "@/components/ui/stepper";
import { Step1, type ITripForm } from ".";
import StepperAction from "./stepper-action";

const { Stepper, useStepper } = defineStepper(
  {
    id: "trip-title",
    title: "Title",
    panel: ({ initialData }: ITripForm) => <Step1 initialData={initialData} />,
  },
  {
    id: "locs",
    title: "Give it a name",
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
              disabled={!initialData?.id}
              className="cursor-pointer"
              onClick={() => methods.goTo(step.id)}
            >
              <Stepper.Title>{step.title}</Stepper.Title>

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
