import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { UpsertMeetingPointArgs } from "@/features/trips/type";

export function useUpsertMeetingPoint(tripId: string) {
  const mutation = useMutation(
    trpc.trip.upsertItinerary.mutationOptions({
      async onMutate(variables) {
        await queryClient.cancelQueries(
          trpc.trip.getById.queryFilter({ id: tripId }),
        );

        const previousTrip = queryClient.getQueryData(
          trpc.trip.getById.queryKey({ id: tripId }),
        );

        const tempId = `temp-${Date.now()}`;
        const optimisticItinerary = {
          id: tempId,
          name: variables.name,
          locationId: `temp-loc-${Date.now()}`,
          type: variables.type,
          time:
            variables.time instanceof Date
              ? variables.time.toISOString()
              : String(variables.time),
          description: variables.description ?? null,
          tripId,
          order: variables.order ?? 0,
          location: {
            ...variables.location,
            id: variables.location.id || `temp-loc-${Date.now()}`,
            longitude: String(variables.location.longitude),
            latitude: String(variables.location.latitude),
          },
        };

        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: tripId }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                MEETING_POINT: [
                  ...oldData.itineraries.MEETING_POINT,
                  optimisticItinerary,
                ],
              },
            };
          },
        );

        return { previousTrip, tempId };
      },

      onSuccess(result, _variables, context) {
        queryClient.setQueryData(
          trpc.trip.getById.queryKey({ id: tripId }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              itineraries: {
                ...oldData.itineraries,
                MEETING_POINT: oldData.itineraries.MEETING_POINT.map((dest) =>
                  dest.id === context?.tempId
                    ? { ...result, isOptimistic: false }
                    : dest,
                ),
              },
            };
          },
        );

        toast.success("Meeting point has been created", {
          description: format(result.time, "PPPp", { locale: fr }),
          position: "top-center",
        });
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
    upsertPoint: async (args: UpsertMeetingPointArgs) =>
      mutation.mutate({ ...args, type: "MEETING_POINT" }),
    isPending: mutation.isPending,
  };
}
