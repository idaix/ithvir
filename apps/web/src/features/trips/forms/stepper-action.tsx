import { Button } from "@/components/ui/button";
import { useStepper } from "./stepper";
import { Spinner } from "@/components/ui/spinner";

interface IProps {
  pending?: boolean;
  changed?: boolean;
  isNew?: boolean;
}

const StepperAction = ({
  pending = false,
  changed = false,
  isNew = false,
}: IProps) => {
  const stepper = useStepper();
  return (
    <div className="flex justify-end gap-2">
      {!stepper.isFirst && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => stepper.prev()}
          disabled={stepper.isFirst}
        >
          Back
        </Button>
      )}

      {isNew && (
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? <Spinner /> : "Create"}
        </Button>
      )}

      {changed && !isNew && (
        <Button type="submit" variant="default" disabled={pending}>
          {pending ? <Spinner /> : "Save"}
        </Button>
      )}

      {!isNew && !changed && !stepper.isLast && (
        <Button
          type="button"
          variant="outline"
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
