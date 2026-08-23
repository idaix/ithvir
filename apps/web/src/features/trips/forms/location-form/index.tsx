import { Separator } from "@/components/ui/separator";
import type { ITripInitialData } from "../../type";
import StepperAction from "../stepper-action";
import { Form } from "./locations-form";

export function LocationsForm({ initialData }: ITripInitialData) {
  return (
    <div className="grid ">
      <Form initialData={initialData} type="DESTINATION" />
      <div className="relative py-10">
        <Separator />
        <span className="bg-background text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 text-xs">
          Optional | if different departure point
        </span>
      </div>
      <Form initialData={initialData} type="MEETING_POINT" />
      <StepperAction />
    </div>
  );
}
