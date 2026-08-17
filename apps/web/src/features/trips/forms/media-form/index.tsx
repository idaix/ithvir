import { useState, useCallback } from "react";
import { trpc, queryClient } from "@/utils/trpc";
import { useStepper } from "../stepper";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import StepperAction from "../stepper-action";
import type { ITripInitialData } from "../../type";
import { MediaUploader } from "@/components/media-uploader/media-uploader";
import type { SortableImage } from "@/components/media-uploader/media-uploader";
export function MediaForm({ initialData }: ITripInitialData) {
  const stepper = useStepper();
  const [images, setImages] = useState<SortableImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [hasChanged, setHasChanged] = useState(false);

  const getPresignedUrlMutation = useMutation(
    trpc.trip.createMediaPresignedUrl.mutationOptions(),
  );
  const upsertMediasMutation = useMutation(
    trpc.trip.upsertMedias.mutationOptions({
      onSuccess: async () => {
        toast.success("Media saved successfully");
        if (initialData?.id) {
          await queryClient.invalidateQueries(
            trpc.trip.getByTripId.queryFilter({ id: initialData.id }),
          );
        }
        setHasChanged(false);
        stepper.next();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const isPending = upsertMediasMutation.isPending || isUploading;

  // Derive default images from existing data
  const defaultImages: SortableImage[] = (initialData?.medias || []).map(
    (media) => ({
      id: media.id,
      src: media.url,
      alt: media.alt || media.url.split("/").pop() || "Image",
      type: "default",
      key: media.url, // In this implementation, the key handles the static path mapping
    }),
  );

  const uploadFn = useCallback(
    async (file: File, onProgress: (progress: number) => void) => {
      if (!initialData?.id) throw new Error("Trip ID is missing");

      const { uploadUrl, key, publicUrl } =
        await getPresignedUrlMutation.mutateAsync({
          tripId: initialData.id,
          fileName: file.name,
          contentType: file.type,
        });

      return new Promise<{ key: string; url: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            onProgress((e.loaded / e.total) * 100);
          }
        });
        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve({ key, url: publicUrl });
          } else {
            reject(new Error("Upload failed"));
          }
        });
        xhr.addEventListener("error", () => {
          console.error("Upload error", xhr.statusText);

          reject(new Error("Network error"));
        });
        xhr.open("PUT", uploadUrl, true);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.send(file);
      });
    },
    [initialData?.id, getPresignedUrlMutation],
  );

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!initialData?.id) return;

    if (isUploading) {
      toast.error("Please wait for uploads to finish.");
      return;
    }

    if (!hasChanged) {
      stepper.next();
      return;
    }

    // Map ordered images to the API payload
    const mediasToSync = images.map((img, index) => ({
      id: img.type === "default" ? img.id : undefined,
      url: img.src,
      alt: img.alt,
      type: "IMAGE" as any,
      order: index,
    }));

    upsertMediasMutation.mutate({
      tripId: initialData.id,
      medias: mediasToSync,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <MediaUploader
        defaultImages={defaultImages}
        onImagesChange={(newImages, uploading) => {
          console.log("newImages", newImages);
          console.log("uploading", uploading);
          setImages(newImages);
          setIsUploading(uploading);
          newImages.length > 0 && setHasChanged(true);
        }}
        uploadFn={uploadFn}
      />
      <StepperAction
        pending={isPending}
        changed={hasChanged}
        isNew={!initialData?.id}
      />
    </form>
  );
}
