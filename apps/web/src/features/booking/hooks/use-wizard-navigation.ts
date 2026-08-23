import { useState, useCallback } from "react";

export function useWizardNavigation(initialStep = 1) {
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [direction, setDirection] = useState<1 | -1>(1);

  const goToStep = useCallback(
    (next: number) => {
      setDirection(next > currentStep ? 1 : -1);
      setCurrentStep(next);
    },
    [currentStep],
  );

  const goBack = useCallback(() => {
    if (currentStep > 1) goToStep(currentStep - 1);
  }, [currentStep, goToStep]);

  const goNext = useCallback(() => {
    goToStep(currentStep + 1);
  }, [currentStep, goToStep]);

  return { currentStep, direction, goToStep, goBack, goNext };
}
