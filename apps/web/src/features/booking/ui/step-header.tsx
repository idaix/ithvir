import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STEP_TITLES } from "../constants";

type StepHeaderProps = {
  currentStep: number;
  onBack: () => void;
};

export function StepHeader({ currentStep, onBack }: StepHeaderProps) {
  return (
    <div className="flex items-center gap-3 mb-6">
      {currentStep > 1 && (
        <Button type="button" size="icon" variant="ghost" onClick={onBack}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
      )}
      <div className="flex-1">
        <span className="text-[10px] font-bold tracking-[0.32px] text-muted-foreground">
          Step {currentStep} of 3
        </span>
        <h2 className="text-lg font-semibold tracking-tight leading-tight">
          {STEP_TITLES[currentStep - 1]}
        </h2>
      </div>
    </div>
  );
}
