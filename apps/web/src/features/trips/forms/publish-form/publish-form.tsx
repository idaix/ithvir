import { trpc, queryClient } from "@/utils/trpc";
import { useStepper } from "../stepper";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ITripInitialData } from "../../type";
import { Button } from "@/components/ui/button";
import { UnpublishedState } from "../../components/unpublished-state";
import { PublishedState } from "../../components/published-state";

export function PublishForm({ initialData }: ITripInitialData) {
  const stepper = useStepper();

  const publishMutation = useMutation(
    trpc.trip.publish.mutationOptions({
      onSuccess: async () => {
        toast.success("Trip is live! Booking link is ready to share.");
        unpublishMutation.reset();
        if (initialData?.id) {
          await queryClient.invalidateQueries({
            queryKey: trpc.trip.getByTripId.queryKey({ id: initialData.id }),
          });
        }
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const unpublishMutation = useMutation(
    trpc.trip.unpublish.mutationOptions({
      onSuccess: async () => {
        toast.success(
          "Trip taken offline. It is no longer visible to clients.",
        );
        publishMutation.reset();
        if (initialData?.id) {
          await queryClient.invalidateQueries({
            queryKey: trpc.trip.getByTripId.queryKey({ id: initialData.id }),
          });
        }
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const handlePublish = () => {
    if (!initialData?.id) return;
    publishMutation.mutate({ tripId: initialData.id });
  };

  const handleUnpublish = () => {
    if (!initialData?.id) return;
    unpublishMutation.mutate({ tripId: initialData.id });
  };

  const isPublished =
    (initialData?.status === "PUBLISHED" && !unpublishMutation.isSuccess) ||
    publishMutation.isSuccess;

  const publicUrl = isPublished
    ? publishMutation.isSuccess && publishMutation.data?.publicUrl
      ? `${window.location.origin}${publishMutation.data.publicUrl}`
      : initialData?.organization?.slug && initialData?.slug
        ? `${window.location.origin}/${initialData.organization.slug}/${initialData.slug}`
        : null
    : null;

  return (
    <div className="space-y-6">
      {isPublished && publicUrl ? (
        <PublishedState
          url={publicUrl}
          slug={initialData?.slug}
          onUnpublish={handleUnpublish}
          isPending={unpublishMutation.isPending}
        />
      ) : (
        <UnpublishedState
          tripId={initialData?.id ?? ""}
          isPending={publishMutation.isPending}
          onPublish={handlePublish}
        />
      )}

      <div className="flex justify-end pt-4">
        {!stepper.isFirst && (
          <Button type="button" variant="ghost" onClick={() => stepper.prev()}>
            Back
          </Button>
        )}
      </div>
    </div>
  );
}
