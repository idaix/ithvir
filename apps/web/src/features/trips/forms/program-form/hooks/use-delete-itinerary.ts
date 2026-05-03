import { useMutation } from "@tanstack/react-query";
import { trpc, queryClient } from "@/utils/trpc";
import { toast } from "sonner";
import { useState } from "react";

export function useDeleteItinerary(tripId: string) {
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const mutation = useMutation(
    trpc.tripProgram.deleteItinerary.mutationOptions({
      onMutate: (variables) => {
        setIsDeletingId(variables.id);
      },
      onSuccess: async () => {
        toast.success("Itinerary segment removed");
        await queryClient.invalidateQueries(
          trpc.tripProgram.getByTripId.queryFilter({ tripId }),
        );
        setIsDeletingId(null);
      },
      onError: (error) => {
        toast.error(error.message);
        setIsDeletingId(null);
      },
    }),
  );

  return {
    deleteItinerary: (id: string) => mutation.mutate({ id }),
    isDeletingId,
  };
}
