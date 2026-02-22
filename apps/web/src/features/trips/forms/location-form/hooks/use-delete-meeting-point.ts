import { queryClient, trpc } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

export function useDeleteMeetingPoint(tripId: string) {
  const mutation = useMutation(
    trpc.trip.deleteItinerary.mutationOptions({
      async onMutate(variables) {
        await queryClient.cancelQueries(
          trpc.trip.getById.queryFilter({ id: tripId }),
        );

        const previousTrip = queryClient.getQueryData(
          trpc.trip.getById.queryKey({ id: tripId }),
        );

        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: tripId }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                MEETING_POINT: oldData.itineraries.MEETING_POINT.filter(
                  (dest) => dest.id !== variables.id,
                ),
              },
            };
          },
        );

        return { previousTrip };
      },

      onSuccess() {
        toast.success("Meeting point deleted");
      },

      onError(error, _variables, context) {
        if (context?.previousTrip) {
          queryClient.setQueryData(
            trpc.trip.getById.queryKey({ id: tripId }),
            context.previousTrip,
          );
        }
        toast.error(error.message);
      },
    }),
  );

  return {
    deletePoint: (id: string) => mutation.mutate({ id }),
    isDeletingId: mutation.isPending ? mutation.variables?.id : null,
  };
}
