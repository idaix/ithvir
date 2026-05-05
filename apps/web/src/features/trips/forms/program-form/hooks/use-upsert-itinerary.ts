import { useMutation } from "@tanstack/react-query";
import { trpc, queryClient } from "@/utils/trpc";
import { toast } from "sonner";

export function useUpsertItinerary(tripId: string) {
  const mutation = useMutation(
    trpc.tripProgram.upsertItinerary.mutationOptions({
      onSuccess: async () => {
        toast.success("Itinerary segment saved");
        await queryClient.invalidateQueries(
          trpc.tripProgram.getByTripId.queryFilter({ tripId }),
        );
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  return {
    upsertItinerary: mutation.mutateAsync,
    isPending: mutation.isPending,
  };
}
