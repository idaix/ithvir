import { Button } from "@/components/ui/button";
import { useStepper } from "./stepper";
import { Spinner } from "@/components/ui/spinner";

interface IProps {
  pending?: boolean;
  changed?: boolean;
}

const StepperAction = ({ pending = false, changed = false }: IProps) => {
  const stepper = useStepper();
  return (
    <div className="flex justify-end gap-2">
      {/* <Button
        type="button"
        variant="outline"
        onClick={() => stepper.prev()}
        disabled={stepper.isFirst}
      >
        Back
      </Button> */}

      {changed && (
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner /> : "Save"}
        </Button>
      )}

      {!changed && !stepper.isLast && (
        <Button
          type="button"
          onClick={() => !stepper.isLast && stepper.next()}
          disabled={pending}
        >
          {pending ? <Spinner /> : "Continue"}
        </Button>
      )}
    </div>
  );
};

export default StepperAction;
