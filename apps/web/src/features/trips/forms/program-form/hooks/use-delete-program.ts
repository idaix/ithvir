import { useMutation } from "@tanstack/react-query";
import { trpc, queryClient } from "@/utils/trpc";
import { toast } from "sonner";
import { useState } from "react";

export function useDeleteProgram(tripId: string) {
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const mutation = useMutation(
    trpc.tripProgram.delete.mutationOptions({
      onMutate: (variables) => {
        setIsDeletingId(variables.id);
      },
      onSuccess: async () => {
        toast.success("Program day removed");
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
    deleteProgram: (id: string) => mutation.mutate({ id }),
    isDeletingId,
  };
}
