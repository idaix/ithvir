import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ReactNode } from "react";

interface FormDialogProps {
  // Content
  title: string;
  description?: string;
  children: ReactNode;

  // Footer behaviour
  formId: string;
  isPending: boolean;
  canSubmit: boolean;
  submitLabel?: string;
  onCancel?: () => void;
}

export function FormDialog({
  title,
  description,
  children,
  formId,
  isPending,
  canSubmit,
  submitLabel = "Save",
  onCancel,
}: FormDialogProps) {
  return (
    <DialogPopup>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>

      <DialogPanel scrollFade className="grid gap-4 overflow-y-auto">
        {children}
      </DialogPanel>

      <DialogFooter variant="bare">
        <DialogClose
          className="flex-1"
          render={
            <Button variant="ghost" type="button" onClick={onCancel}>
              Cancel
            </Button>
          }
        />
        <Button
          form={formId}
          className="flex-1"
          type="submit"
          variant="outline"
          disabled={!canSubmit || isPending}
        >
          {isPending ? <Spinner className="w-4 h-4" /> : submitLabel}
        </Button>
      </DialogFooter>
    </DialogPopup>
  );
}
