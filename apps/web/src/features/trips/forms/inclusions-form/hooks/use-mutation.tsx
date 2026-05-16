import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

interface UseFormMutationOptions {
  onSuccess?: () => void;
}

export function useFormMutation(
  tripId: string,
  { onSuccess }: UseFormMutationOptions = {},
) {
  const updateMutation = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: async (_, variables) => {
        toast.success("Trip updated");
        await queryClient.invalidateQueries(
          trpc.trip.getByTripId.queryFilter({ id: variables.id }),
        );
        onSuccess?.();
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  return {
    update: async (args: {
      tripId: string;
      included: string | null;
      excluded: string | null;
    }) =>
      updateMutation.mutate({
        id: args.tripId,
        included: args.included,
        excluded: args.excluded,
      }),
    isPending: updateMutation.isPending,
  };
}
