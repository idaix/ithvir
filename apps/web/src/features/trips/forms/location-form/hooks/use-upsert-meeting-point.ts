import { trpc, queryClient } from "@/utils/trpc";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { UpsertMeetingPointArgs } from "@/features/trips/type";
import type { PointType } from "@/features/trips/type";

export function useUpsertMeetingPoint(
  tripId: string,
  itineraryType: PointType = "MEETING_POINT",
) {
  const mutation = useMutation(
    trpc.trip.upsertItinerary.mutationOptions({
      async onMutate(variables) {
        await queryClient.cancelQueries(
          trpc.trip.getByTripId.queryFilter({ id: tripId }),
        );

        const previousTrip = queryClient.getQueryData(
          trpc.trip.getByTripId.queryKey({ id: tripId }),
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
          trpc.trip.getByTripId.queryKey({ id: tripId }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              locations: {
                ...oldData.locations,
                [itineraryType]: [
                  ...oldData.locations[itineraryType],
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
          trpc.trip.getByTripId.queryKey({ id: tripId }),
          (oldData) => {
            if (!oldData) return oldData;
            return {
              ...oldData,
              locations: {
                ...oldData.locations,
                [itineraryType]: oldData.locations[itineraryType].map(
                  (dest: any) =>
                    dest.id === context?.tempId
                      ? { ...result, isOptimistic: false }
                      : dest,
                ),
              },
            };
          },
        );

        toast.success(
          itineraryType === "MEETING_POINT"
            ? "Meeting point has been created"
            : "Destination has been created",
          {
            description:
              result.name +
              (result.time && result.type !== "DESTINATION"
                ? " at " + format(result.time, "HH:mm", { locale: fr })
                : ""),
            position: "top-center",
          },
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
    upsertPoint: async (args: UpsertMeetingPointArgs) =>
      mutation.mutate({
        ...args,
        location: {
          ...args.location,
          address: args.location.address ?? "",
        },
        type: itineraryType,
      }),
    isPending: mutation.isPending,
  };
}
