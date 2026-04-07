// hooks/use-title-mutation.ts
import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

export function useFormMutation(tripId?: string) {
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
      onSuccess: (_, variables) =>
        toast.success("Trip updated - " + variables.title),
      onError: (error) => toast.error(error.message),
    }),
  );

  return {
    create: async (args: { title: string }) => createMutation.mutate(args), // ✅ Promise<void>
    update: async (args: { tripId: string; title: string }) =>
      updateMutation.mutate({ id: args.tripId, title: args.title }), // ✅ Promise<void>
    isPending: createMutation.isPending || updateMutation.isPending,
  };
}
