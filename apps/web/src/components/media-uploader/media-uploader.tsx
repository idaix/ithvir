import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Sortable,
  SortableItem,
  SortableItemHandle,
} from "@/components/ui/sortable";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  CircleAlertIcon,
  CloudUploadIcon,
  GripVerticalIcon,
  XIcon,
} from "lucide-react";

export interface ImageFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: "uploading" | "completed" | "error";
  error?: string;
  key?: string;
  url?: string;
}

export type SortableImage = {
  id: string;
  src: string;
  alt: string;
  type: "default" | "uploaded";
  key?: string;
};

export interface ImageUploadProps {
  maxFiles?: number;
  maxSize?: number;
  accept?: string;
  className?: string;
  defaultImages?: SortableImage[];
  onImagesChange?: (images: SortableImage[], isUploading: boolean) => void;
  uploadFn?: (
    file: File,
    onProgress: (progress: number) => void,
  ) => Promise<{ key: string; url: string }>;
}

export function MediaUploader({
  maxFiles = 5,
  maxSize = 10 * 1024 * 1024,
  accept = "image/*",
  className,
  defaultImages = [],
  onImagesChange,
  uploadFn,
}: ImageUploadProps) {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [allImages, setAllImages] = useState<SortableImage[]>(defaultImages);

  // Fast lookup of upload state (progress / status) by image id
  const uploadState = useMemo(
    () => new Map(images.map((img) => [img.id, img])),
    [images],
  );

  const createSortableImage = useCallback(
    (imageFile: ImageFile): SortableImage => ({
      id: imageFile.id,
      src: imageFile.url || imageFile.preview,
      alt: imageFile.file.name,
      type: "uploaded",
      key: imageFile.key,
    }),
    [],
  );

  useEffect(() => {
    setAllImages((prev) => prev.filter((item) => item && item.id));
    setImages((prev) => prev.filter((item) => item && item.id));
  }, []);

  useEffect(() => {
    const isUploading = images.some((img) => img.status === "uploading");
    onImagesChange?.(allImages, isUploading);
  }, [images, allImages, onImagesChange]);

  const validateFile = (file: File): string | null => {
    if (!file.type.startsWith("image/")) {
      return "File must be an image";
    }
    if (file.size > maxSize) {
      return `File size must be less than ${(maxSize / 1024 / 1024).toFixed(1)}MB`;
    }
    if (images.length >= maxFiles) {
      return `Maximum ${maxFiles} files allowed`;
    }
    return null;
  };

  const addImages = useCallback(
    (files: FileList | File[]) => {
      const newImages: ImageFile[] = [];
      const newErrors: string[] = [];

      Array.from(files).forEach((file) => {
        const error = validateFile(file);
        if (error) {
          newErrors.push(`${file.name}: ${error}`);
          return;
        }

        const imageFile: ImageFile = {
          id: `${Date.now()}-${Math.random()}`,
          file,
          preview: URL.createObjectURL(file),
          progress: 0,
          status: "uploading",
        };

        newImages.push(imageFile);
      });

      if (newErrors.length > 0) {
        setErrors((prev) => [...prev, ...newErrors]);
      }

      if (newImages.length > 0) {
        const updatedImages = [...images, ...newImages];
        setImages(updatedImages);

        // We initially add them with preview URL
        const newSortableImages = newImages.map(createSortableImage);
        setAllImages((prev) => [...prev, ...newSortableImages]);

        newImages.forEach((imageFile) => {
          handleUpload(imageFile);
        });
      }
    },
    [images, maxSize, maxFiles, createSortableImage],
  );

  const handleUpload = async (imageFile: ImageFile) => {
    if (!uploadFn) {
      // simulate upload if none provided
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 20;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
          setImages((prev) =>
            prev.map((img) =>
              img.id === imageFile.id
                ? {
                    ...img,
                    progress: 100,
                    status: "completed" as const,
                    key: "mock-key",
                    url: img.preview,
                  }
                : img,
            ),
          );
        } else {
          setImages((prev) =>
            prev.map((img) =>
              img.id === imageFile.id ? { ...img, progress } : img,
            ),
          );
        }
      }, 100);
      return;
    }

    try {
      const { key, url } = await uploadFn(imageFile.file, (progress) => {
        setImages((prev) =>
          prev.map((img) =>
            img.id === imageFile.id ? { ...img, progress } : img,
          ),
        );
      });

      setImages((prev) =>
        prev.map((img) =>
          img.id === imageFile.id
            ? { ...img, progress: 100, status: "completed" as const, key, url }
            : img,
        ),
      );

      // update allImages with actual URL and key once done
      setAllImages((prev) =>
        prev.map((img) =>
          img.id === imageFile.id ? { ...img, src: url, key: key } : img,
        ),
      );
    } catch (err: any) {
      setImages((prev) =>
        prev.map((img) =>
          img.id === imageFile.id
            ? {
                ...img,
                status: "error" as const,
                error: err.message || "Upload failed",
              }
            : img,
        ),
      );
      setErrors((prev) => [
        ...prev,
        `${imageFile.file.name}: ${err.message || "Upload failed"}`,
      ]);
    }
  };

  const removeImage = useCallback(
    (id: string) => {
      // Remove from allImages
      setAllImages((prev) => prev.filter((img) => img.id !== id));

      // If it's an uploaded image, also remove from images array and revoke URL
      const uploadedImage = images.find((img) => img.id === id);
      if (uploadedImage) {
        URL.revokeObjectURL(uploadedImage.preview);
        setImages((prev) => prev.filter((img) => img.id !== id));
      }
    },
    [images],
  );

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        addImages(files);
      }
    },
    [addImages],
  );

  const openFileDialog = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = accept;
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files) {
        addImages(target.files);
      }
    };
    input.click();
  }, [accept, addImages]);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const isUploadingAny = images.some((img) => img.status === "uploading");

  return (
    <div className={cn("w-full", className)}>
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Upload Area */}
        <div
          className={cn(
            "rounded-lg border border-dashed transition-colors",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/50",
          )}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center px-4 py-8 text-center">
            <CloudUploadIcon className="text-muted-foreground mb-3 size-5" />
            <h3 className="text-foreground mb-0.5 text-sm font-medium">
              Choose a file or drag & drop here
            </h3>
            <span className="text-muted-foreground mb-4 block text-xs">
              JPEG, PNG, up to {formatBytes(maxSize)}
            </span>
            <Button size="sm" variant="outline" onClick={openFileDialog}>
              Browse files
            </Button>
          </div>
        </div>

        {/* Image Grid with Sortable */}
        {allImages.length > 0 && (
          <div className="mb-4">
            <Sortable
              value={allImages.map((item) => item.id)}
              onValueChange={(newItemIds) => {
                // Reconstruct the allImages array based on the new order
                const newAllImages = newItemIds
                  .map((itemId) => {
                    // First try to find in allImages (default images)
                    const existingImage = allImages.find(
                      (img) => img.id === itemId,
                    );
                    if (existingImage) return existingImage;

                    // If not found, it's a newly uploaded image
                    const uploadedImage = images.find(
                      (img) => img.id === itemId,
                    );
                    if (uploadedImage) {
                      return createSortableImage(uploadedImage);
                    }
                    return null;
                  })
                  .filter((item): item is SortableImage => item !== null);

                setAllImages(newAllImages);

                toast.success("Images reordered successfully!", {
                  duration: 3000,
                });
              }}
              getItemValue={(item) => item}
              strategy="grid"
              className="grid grid-cols-5 gap-2.5"
            >
              {allImages.map((item, index) => {
                const upload = uploadState.get(item.id);
                const isUploading = upload?.status === "uploading";
                const isError = upload?.status === "error";
                const progress = upload?.progress ?? 100;
                const isCover = index === 0;

                return (
                  <SortableItem
                    key={item.id}
                    value={item.id}
                    className={cn(isCover && "col-span-2 row-span-2")}
                  >
                    <div
                      className={cn(
                        "group/item bg-muted relative flex h-full w-full shrink-0 items-center justify-center overflow-hidden rounded-lg transition-opacity duration-200 data-[dragging=true]:z-50",
                        !isCover && "aspect-square",
                        isUploading && "pointer-events-none",
                      )}
                      aria-disabled={isUploading}
                    >
                      {/* Progress bar — unchanged */}
                      {isUploading && (
                        <div className="bg-foreground/10 absolute inset-x-0 top-0 z-20 h-0.75">
                          <div
                            className="bg-foreground h-full transition-[width] duration-300 ease-out"
                            style={{ width: `${Math.round(progress)}%` }}
                          />
                        </div>
                      )}

                      <img
                        src={item.src}
                        className={cn(
                          "pointer-events-none h-full w-full rounded-lg object-cover transition-all duration-300",
                          isUploading && "opacity-40 grayscale",
                          isError && "opacity-40",
                        )}
                        alt={item.alt}
                      />

                      {/* Cover badge — marks the main image */}
                      {isCover && !isUploading && (
                        <span className="bg-background/80 text-foreground absolute bottom-2 inset-s-2 z-10 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest backdrop-blur-sm">
                          Cover
                        </span>
                      )}

                      {/* Uploading / error / drag handle / remove — all unchanged */}
                      {isUploading && (
                        <span className="text-foreground absolute inset-0 z-10 flex items-center justify-center text-xs font-medium tabular-nums">
                          {Math.round(progress)}%
                        </span>
                      )}
                      {isError && (
                        <span className="text-destructive absolute inset-0 z-10 flex items-center justify-center">
                          <CircleAlertIcon className="size-5" />
                        </span>
                      )}
                      {!isUploading && (
                        <SortableItemHandle className="absolute inset-s-2 top-2 cursor-grab opacity-0 transition-opacity group-hover/item:opacity-100 active:cursor-grabbing">
                          <Button
                            variant="outline"
                            size="icon"
                            className="size-6 rounded-full border-none shadow-none dark:bg-zinc-800 hover:dark:bg-zinc-700"
                          >
                            <GripVerticalIcon className="size-3.5" />
                          </Button>
                        </SortableItemHandle>
                      )}
                      <Button
                        onClick={() => removeImage(item.id)}
                        variant="outline"
                        size="icon"
                        className={cn(
                          "absolute inset-e-2 top-2 size-6 rounded-full border-none opacity-0 shadow-none transition-opacity group-hover/item:opacity-100 dark:bg-zinc-800 hover:dark:bg-zinc-700",
                          isUploading && "pointer-events-auto opacity-100",
                        )}
                      >
                        <XIcon className="size-3.5" />
                      </Button>
                    </div>
                  </SortableItem>
                );
              })}
            </Sortable>
          </div>
        )}
      </div>
      {/* Helper text */}
      <p className="text-muted-foreground mt-3 text-xs">
        Up to {maxFiles} images · drag to reorder
        {images.length > 0 && ` · ${images.length}/${maxFiles} uploaded`}
        {isUploadingAny && " · uploading…"}
      </p>

      {/* Error Messages */}
      {errors.length > 0 && (
        <Alert variant="error" className="mt-4">
          <CircleAlertIcon />
          <AlertTitle>File upload error(s)</AlertTitle>
          <AlertDescription>
            {errors.map((error, index) => (
              <p key={index} className="last:mb-0">
                {error}
              </p>
            ))}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
