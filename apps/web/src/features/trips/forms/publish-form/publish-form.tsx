import { useState } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import { useStepper } from "../stepper";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ITripForm } from "../../type";
import { Button } from "@/components/ui/button";
import { UnpublishedState } from "../../components/unpublished-state";
import { PublishedState } from "../../components/published-state";

export function PublishForm({ initialData }: ITripForm) {
  const stepper = useStepper();
  const [publicUrl, setPublicUrl] = useState<string | null>(
    initialData?.status === "PUBLISHED"
      ? `${window.location.origin}/${initialData?.organization?.slug}/trips/${initialData?.slug}`
      : null,
  );

  const publishMutation = useMutation(
    trpc.trip.publish.mutationOptions({
      onSuccess: async (data) => {
        toast.success("Trip published successfully!");
        setPublicUrl(`${window.location.origin}${data.publicUrl}`);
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

  const isPublished =
    initialData?.status === "PUBLISHED" || publishMutation.isSuccess;

  return (
    <div className="space-y-6">
      {isPublished && publicUrl ? (
        <PublishedState url={publicUrl} slug={initialData?.slug} />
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
