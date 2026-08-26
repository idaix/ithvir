import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STEP_TITLES } from "../constants";

type StepHeaderProps = {
	currentStep: number;
	onBack: () => void;
};

export function StepHeader({ currentStep, onBack }: StepHeaderProps) {
	return (
		<div className="mb-6 flex items-center gap-3">
			{currentStep > 1 && (
				<Button type="button" size="icon" variant="ghost" onClick={onBack}>
					<ChevronLeft className="h-4 w-4" />
				</Button>
			)}
			<div className="flex-1">
				<span className="font-bold text-[10px] text-muted-foreground tracking-[0.32px]">
					Step {currentStep} of 3
				</span>
				<h2 className="font-semibold text-lg leading-tight tracking-tight">
					{STEP_TITLES[currentStep - 1]}
				</h2>
			</div>
		</div>
	);
}
