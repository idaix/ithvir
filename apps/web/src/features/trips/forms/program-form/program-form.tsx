import { useState } from "react";
import { trpc } from "@/utils/trpc";
import { Dialog } from "@/components/ui/dialog";
import { FormDialog } from "@/components/form-dialog";
import StepperAction from "../stepper-action";
import type { ITripForm } from "../../type";
import { useQuery } from "@tanstack/react-query";
import { useUpsertProgram } from "./hooks/use-upsert-program";
import { useDeleteProgram } from "./hooks/use-delete-program";
import { useForm } from "./hooks/use-form";
import { ProgramList } from "./components/program-list";

type EditingDay = {
  id?: string;
  dayNumber: number;
  title: string;
  description: string;
} | null;

export function ProgramForm({ initialData }: ITripForm) {
  if (!initialData) return null;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<EditingDay>(null);

  const { data: programs = [] } = useQuery(
    trpc.tripProgram.getByTripId.queryOptions({ tripId: initialData.id }),
  );

  const { upsertProgram, isPending } = useUpsertProgram(initialData.id);
  const { deleteProgram, isDeletingId } = useDeleteProgram(initialData.id);

  const { form, canSubmit } = useForm({
    tripId: initialData.id,
    dayNumber: editingDay?.dayNumber || programs.length + 1,
    defaultValues: {
      title: editingDay?.title || "",
      description: editingDay?.description || "",
    },
    onSubmit: upsertProgram,
    onSuccess: () => setDialogOpen(false),
  });

  const handleAdd = () => {
    setEditingDay({
      dayNumber: programs.length + 1,
      title: "",
      description: "",
    });
    form.reset();
    setDialogOpen(true);
  };

  const handleEdit = (day: any) => {
    setEditingDay({
      id: day.id,
      dayNumber: day.dayNumber,
      title: day.title,
      description: day.description || "",
    });
    form.reset({
      title: day.title,
      description: day.description || "",
    });
    setDialogOpen(true);
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <ProgramList
        days={programs}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={deleteProgram}
        deletingId={isDeletingId}
      />

      <FormDialog
        title={`Day ${editingDay?.dayNumber}`}
        description="Add details for this day of the trip."
        formId="program-form"
        isPending={isPending}
        canSubmit={canSubmit}
        submitLabel="Save Day"
        onCancel={() => {
          setDialogOpen(false);
          form.reset();
        }}
      >
        <form
          id="program-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="grid gap-5 mt-4"
        >
          <form.AppField
            name="title"
            children={(field) => (
              <field.TextField
                label="Title"
                placeholder="e.g., Arrival & Welcome Dinner"
                type="text"
                description="Give this day a clear, attractive title"
              />
            )}
          />

          <form.AppField
            name="description"
            children={(field) => (
              <field.RichTextField
                label="Description"
                description="Describe the activities, meals, and accommodations for the day"
                style="normal"
              />
            )}
          />
        </form>
      </FormDialog>

      <div className="mt-8">
        <StepperAction pending={false} changed={false} isNew={false} />
      </div>
    </Dialog>
  );
}
