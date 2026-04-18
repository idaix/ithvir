import { queryClient, trpc } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PointType } from "@/features/trips/type";

export function useDeleteMeetingPoint(
  tripId: string,
  itineraryType: PointType = "MEETING_POINT",
) {
  const mutation = useMutation(
    trpc.trip.deleteItinerary.mutationOptions({
      async onMutate(variables) {
        await queryClient.cancelQueries(
          trpc.trip.getByTripId.queryFilter({ id: tripId }),
        );

        const previousTrip = queryClient.getQueryData(
          trpc.trip.getByTripId.queryKey({ id: tripId }),
        );

        queryClient.setQueryData(
          trpc.trip.getByTripId.queryKey({ id: tripId }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                [itineraryType]: oldData.itineraries[itineraryType].filter(
                  (dest) => dest.id !== variables.id,
                ),
              },
            };
          },
        );

        return { previousTrip };
      },

      onSuccess() {
        toast.success(
          itineraryType === "MEETING_POINT"
            ? "Meeting point deleted"
            : "Destination deleted",
        );
      },

      onError(error, _variables, context) {
        if (context?.previousTrip) {
          queryClient.setQueryData(
            trpc.trip.getByTripId.queryKey({ id: tripId }),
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
