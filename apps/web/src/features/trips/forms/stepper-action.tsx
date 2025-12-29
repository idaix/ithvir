import { Button } from "@/components/ui/button";
import { useStepper } from "./stepper";
import { Spinner } from "@/components/ui/spinner";

interface IProps {
  pending?: boolean;
}

const StepperAction = ({ pending = false }: IProps) => {
  const stepper = useStepper();
  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => stepper.prev()}
        disabled={stepper.isFirst}
      >
        Back
      </Button>

      <Button type="submit" disabled={pending}>
        {pending ? <Spinner /> : "Continue"}
      </Button>
    </div>
  );
};

export default StepperAction;
