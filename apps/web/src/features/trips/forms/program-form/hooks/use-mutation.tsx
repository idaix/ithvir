import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ProgramFormValues } from "./use-form";

interface UseFormMutationOptions {
  onSuccess?: () => void;
}

export function useFormMutation(
  tripId: string,
  { onSuccess }: UseFormMutationOptions = {},
) {
  // Inner mutation performs the network call only — success/error orchestration
  // (toast, invalidation, stepper.next) is handled by the outer mutation below
  // so it runs exactly once per save, not once per day.
  const upsertProgram = useMutation(
    trpc.tripProgram.upsert.mutationOptions({
      onError: (error) => toast.error(error.message),
    }),
  );

  const mutation = useMutation({
    mutationFn: async (values: ProgramFormValues) => {
      for (const day of values.days) {
        const title = day.title.trim();
        // Skip days with no title — an empty title means the user cleared it
        // or never named the day, so there's nothing to persist.
        if (!title) continue;
        await upsertProgram.mutateAsync({
          tripId,
          dayNumber: day.dayNumber,
          title,
        });
      }
    },
    onSuccess: async () => {
      toast.success("Itinerary saved");
      await queryClient.invalidateQueries(
        trpc.tripProgram.getByTripId.queryFilter({ tripId }),
      );
      onSuccess?.();
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    submit: (values: ProgramFormValues) => mutation.mutateAsync(values),
    isPending: mutation.isPending,
  };
}
