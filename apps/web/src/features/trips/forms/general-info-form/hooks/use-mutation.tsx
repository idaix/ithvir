import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

interface UseFormMutationOptions {
  onSuccess?: () => void;
}

export function useFormMutation(
  tripId?: string,
  { onSuccess }: UseFormMutationOptions = {},
) {
  const navigate = useNavigate({
    from: "/dashboard/trips/create/$tripId",
  });

  const createMutation = useMutation(
    trpc.trip.createByTitle.mutationOptions({
      onSuccess: (res) => {
        toast.success("Trip created");
        navigate({
          to: "/dashboard/trips/create/$tripId",
          params: { tripId: res?.id },
        });
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const updateMutation = useMutation(
    trpc.trip.update.mutationOptions({
      onSuccess: async (_, variables) => {
        toast.success("Trip updated");
        // Invalidate so the route's useQuery subscription re-fetches fresh data,
        // which flows down to FormHeader, isNew, and form default values.
        await queryClient.invalidateQueries(
          trpc.trip.getById.queryFilter({ id: variables.id }),
        );
        onSuccess?.();
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  return {
    create: async (args: { title: string }) => createMutation.mutate(args),
    update: async (args: { tripId: string; title: string }) =>
      updateMutation.mutate({ id: args.tripId, title: args.title }),
    isPending: createMutation.isPending || updateMutation.isPending,
  };
}

