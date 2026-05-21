import { useState } from "react";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Trash2, AlertTriangle } from "lucide-react";

interface DeleteTripDialogProps {
  tripId: string;
  tripTitle: string;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
}

export const DeleteTripDialog = ({
  tripId,
  tripTitle,
  onDelete,
  isDeleting,
}: DeleteTripDialogProps) => {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <AlertDialog
        onOpenChange={(o) => {
          if (!o && !confirmOpen) {
            // When trying to close, open confirmation if we haven't confirmed
            setConfirmOpen(true);
          } else {
            setOpen(o);
          }
        }}
        open={open}
      >
        <Button
          variant="destructive-outline"
          size="icon"
          className="shrink-0"
          disabled={isDeleting}
          title="Delete trip"
          onClick={() => setOpen(true)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete trip?
            </AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">
                "{tripTitle}"
              </span>{" "}
              will be permanently deleted. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>
              Cancel
            </AlertDialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                setOpen(false);
                onDelete(tripId);
              }}
              disabled={isDeleting}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
              {isDeleting ? "Deleting..." : "Delete trip"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
