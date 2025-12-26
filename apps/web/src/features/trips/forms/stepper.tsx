import * as React from "react";
import { defineStepper } from "@/components/ui/stepper";
import { Step1 } from ".";

const { Stepper, useStepper } = defineStepper(
  {
    id: "trip-name",
    title: "Give it a name",
    panel: <Step1 />,
  },
  {
    id: "trip-locations",
    title: "Where are we going?",
    panel: <Step1 />,
  }
);

export function TripFormStepper() {
  return (
    <Stepper.Provider variant="vertical" tracking>
      {({ methods }) => (
        <Stepper.Navigation>
          {methods.all.map((step) => (
            <Stepper.Step
              key={step.id}
              of={step.id}
              // To-Do: if !initialData -> do not allow
              className="cursor-pointer"
              onClick={() => methods.goTo(step.id)}
            >
              <Stepper.Title>{step.title}</Stepper.Title>

              {methods.when(step.id, () => (
                <Stepper.Panel>{step.panel}</Stepper.Panel>
              ))}
            </Stepper.Step>
          ))}
        </Stepper.Navigation>
      )}
    </Stepper.Provider>
  );
}

export { useStepper };
