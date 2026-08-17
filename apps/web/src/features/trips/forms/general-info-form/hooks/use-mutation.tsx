import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

interface UseFormMutationOptions {
  onSuccess?: () => void;
}

export function useFormMutation(
  tripId: string,
  { onSuccess }: UseFormMutationOptions = {},
) {
  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

  const updateMutation = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: async (_, variables) => {
        toast.success("Trip updated");
        // Invalidate so the route's useQuery subscription re-fetches fresh data,
        // which flows down to FormHeader, isNew, and form default values.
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
      title: string;
      description: string;
      numberOfDays?: number;
      included: string | null;
      excluded: string | null;
    }) =>
      updateMutation.mutate({
        id: args.tripId,
        title: args.title,
        description: args.description,
        numberOfDays: args.numberOfDays,
        included: args.included,
        excluded: args.excluded,
      }),
    isPending: updateMutation.isPending,
  };
}
