import { useState, useCallback, useEffect, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { Button } from "../ui/button";
import { ImagesIcon, XIcon } from "lucide-react";

// ─────────────────────────────────────────
//  Types
// ─────────────────────────────────────────

export interface GalleryItemData {
  id: string;
  src: string;
  alt?: string;
}

interface ImageGalleryProps {
  images: GalleryItemData[];
  /** Optional title shown in the masonry header */
  title?: string;
}

// ─────────────────────────────────────────
//  Sub-component: Masonry Grid
// ─────────────────────────────────────────

interface MasonryGalleryProps {
  items: GalleryItemData[];
  onImageClick: (index: number) => void;
}

function MasonryGallery({ items, onImageClick }: MasonryGalleryProps) {
  const [loaded, setLoaded] = useState<Set<string | number>>(new Set());

  const handleLoad = useCallback((id: string | number) => {
    setLoaded((prev) => new Set(prev).add(id));
  }, []);

  return (
    <div className="columns-2 gap-2.5 md:columns-3 pb-20">
      {items.map((item, i) => (
        <div
          key={item.id}
          role="button"
          tabIndex={0}
          aria-label={item.alt ?? `Photo ${i + 1}`}
          className={cn(
            "mb-2.5 break-inside-avoid cursor-pointer rounded-lg overflow-hidden",
            "opacity-0 translate-y-3",
            loaded.has(item.id) &&
              "opacity-100 translate-y-0 transition-all duration-500 ease-out",
          )}
          style={{ transitionDelay: `${Math.min(i * 55, 500)}ms` }}
          onClick={() => onImageClick(i)}
          onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "Enter" || e.key === " ") onImageClick(i);
          }}
        >
          <img
            src={item.src}
            alt={item.alt ?? `Photo ${i + 1}`}
            className="w-full h-auto block hover:brightness-90 transition-[filter] duration-300"
            onLoad={() => handleLoad(item.id)}
            loading="lazy"
            draggable={false}
          />
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────
//  Sub-component: Fullscreen Carousel Modal
// ─────────────────────────────────────────

interface FullscreenCarouselProps {
  items: GalleryItemData[];
  startIndex: number;
  onClose: () => void;
}

function FullscreenCarousel({
  items,
  startIndex,
  onClose,
}: FullscreenCarouselProps) {
  // Prevent body scroll
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ESC closes
  useEffect(() => {
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen photo viewer"
    >
      {/* Close */}
      <Button
        size="icon"
        variant="ghost"
        onClick={onClose}
        className="absolute top-4 right-4 z-10"
      >
        <XIcon />
      </Button>

      {/* Carousel */}
      <Carousel
        opts={{ startIndex, align: "center", loop: true }}
        className="w-full max-w-5xl px-14"
      >
        <CarouselContent>
          {items.map((item, i) => (
            <CarouselItem key={item.id}>
              <div className="flex items-center justify-center h-[85vh]">
                <img
                  src={item.src}
                  alt={item.alt ?? `Photo ${i + 1}`}
                  className="max-h-full max-w-full object-contain rounded-lg"
                  draggable={false}
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden md:flex" />
        <CarouselNext className="hidden md:flex " />
      </Carousel>
    </div>
  );
}

// ─────────────────────────────────────────
//  Sub-component: Masonry View overlay
// ─────────────────────────────────────────

interface MasonryViewProps {
  items: GalleryItemData[];
  title?: string;
  onClose: () => void;
}

function MasonryView({ items, title, onClose }: MasonryViewProps) {
  const [fsIndex, setFsIndex] = useState<number | null>(null);

  // Prevent body scroll while masonry is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ESC closes masonry (unless fullscreen is open)
  useEffect(() => {
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && fsIndex === null) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, fsIndex]);

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-background overflow-y-auto animate-in slide-in-from-bottom-4 duration-300"
        role="dialog"
        aria-modal="true"
        aria-label="All photos"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-background/95  backdrop-blur-sm border-b  flex items-center justify-between px-5 py-3.5">
          <span className="text-[15px] font-semibold">
            {title ?? "All photos"}
          </span>
          <Button onClick={onClose} variant="ghost" size="icon">
            <XIcon />
          </Button>
        </div>

        {/* Masonry body */}
        <div className="max-w-4xl mx-auto px-4 pt-4 pb-12">
          <MasonryGallery items={items} onImageClick={(i) => setFsIndex(i)} />
        </div>
      </div>

      {/* Fullscreen Carousel (layered above masonry) */}
      {fsIndex !== null && (
        <FullscreenCarousel
          items={items}
          startIndex={fsIndex}
          onClose={() => setFsIndex(null)}
        />
      )}
    </>
  );
}

// ─────────────────────────────────────────
//  Sub-component: Desktop Split Preview
// ─────────────────────────────────────────

interface DesktopPreviewProps {
  images: GalleryItemData[];
  onImageClick: (index: number) => void;
  onShowAll: () => void;
}

function DesktopPreview({
  images,
  onImageClick,
  onShowAll,
}: DesktopPreviewProps) {
  const [img0, ...rest] = images;
  // Right panel shows up to 4 images
  const rightImages = rest.slice(0, 4);
  const extraCount = images.length - 5; // images beyond the 5 shown

  if (!img0) return null;

  return (
    <div className="relative rounded-2xl overflow-hidden aspect-16/10 flex gap-1 cursor-pointer">
      {/* Left: main image */}
      <div
        className="relative flex-1 min-w-0 group"
        role="button"
        tabIndex={0}
        aria-label={img0.alt ?? "Open gallery"}
        onClick={() => onImageClick(0)}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          if (e.key === "Enter" || e.key === " ") onImageClick(0);
        }}
      >
        <img
          src={img0.src}
          alt={img0.alt ?? "Featured photo"}
          className="w-full rounded-md h-full object-cover group-hover:brightness-90 transition-[filter] duration-300"
          loading="eager"
          draggable={false}
        />
      </div>

      {/* Right: up to 4 images in 2×2 grid */}
      {rightImages.length > 0 && (
        <div
          className={cn(
            "flex-1 min-w-0 grid gap-1",
            rightImages.length === 1
              ? "grid-cols-1 grid-rows-1"
              : rightImages.length === 2
                ? "grid-cols-1 grid-rows-2"
                : rightImages.length === 3
                  ? "grid-cols-2 grid-rows-2"
                  : "grid-cols-2 grid-rows-2",
          )}
        >
          {rightImages.map((img, i) => {
            const isLast = i === rightImages.length - 1;
            const showBadge = isLast && extraCount > 0;

            return (
              <div
                key={img.id}
                role="button"
                tabIndex={0}
                aria-label={img.alt ?? `Photo ${i + 2}`}
                className={cn(
                  "relative overflow-hidden group cursor-pointer",
                  // When only 3 images on right, last one spans 2 columns
                  rightImages.length === 3 && i === 2 && "col-span-2",
                )}
                onClick={() => (showBadge ? onShowAll() : onImageClick(i + 1))}
                onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
                  if (e.key === "Enter" || e.key === " ")
                    showBadge ? onShowAll() : onImageClick(i + 1);
                }}
              >
                <img
                  src={img.src}
                  alt={img.alt ?? `Photo ${i + 2}`}
                  className="w-full h-full rounded-md object-cover group-hover:brightness-90 transition-[filter] duration-300"
                  loading="lazy"
                  draggable={false}
                />
                {showBadge && (
                  <div className="absolute inset-0 bg-black/45 flex items-center justify-center text-white text-xl font-semibold tracking-wide rounded-md">
                    +{extraCount + 1}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* "Show all photos" pill */}
      <Button
        onClick={(e) => {
          e.stopPropagation();
          onShowAll();
        }}
        variant="secondary"
        className="absolute bottom-3.5 right-3.5"
        aria-label="Show all photos"
      >
        <ImagesIcon />
        Show all photos
      </Button>
    </div>
  );
}

// ─────────────────────────────────────────
//  Sub-component: Mobile Horizontal Carousel
// ─────────────────────────────────────────

interface MobileCarouselProps {
  images: GalleryItemData[];
  onImageClick: (index: number) => void;
}

function MobileCarousel({ images, onImageClick }: MobileCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollTo = useCallback(
    (i: number) => {
      api?.scrollTo(i);
    },
    [api],
  );

  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setActiveIndex(api.selectedScrollSnap());
    };

    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  return (
    <div>
      <Carousel
        setApi={setApi}
        opts={{
          align: "start",
          containScroll: false,
        }}
        className="w-full"
      >
        <CarouselContent className="flex gap-2.5 ml-0">
          {images.map((img, i) => (
            <CarouselItem
              key={img.id}
              className="aspect-square rounded-xl overflow-hidden snap-start cursor-pointer pl-0"
              role="button"
              tabIndex={0}
              aria-label={img.alt ?? `Photo ${i + 1}`}
              onClick={() => onImageClick(i)}
              onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
                if (e.key === "Enter" || e.key === " ") onImageClick(i);
              }}
            >
              <img
                src={img.src}
                alt={img.alt ?? `Photo ${i + 1}`}
                className="w-full h-full object-cover hover:brightness-90 transition-[filter] duration-300"
                loading={i < 3 ? "eager" : "lazy"}
                draggable={false}
              />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="flex justify-center gap-1.5 mt-2.5" aria-hidden="true">
        {images.map((_, i) => (
          <button
            key={i}
            onClick={() => scrollTo(i)}
            aria-label={`Go to photo ${i + 1}`}
            className={cn(
              "rounded-full border-0 p-0 transition-all duration-200",
              i === activeIndex
                ? "w-4 h-1.5 bg-card-foreground"
                : "w-1.5 h-1.5 bg-muted-foreground",
            )}
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────
//  Root: ImageGallery
// ─────────────────────────────────────────

export function ImageGallery({ images, title }: ImageGalleryProps) {
  const [masonryOpen, setMasonryOpen] = useState(false);
  const [masonryStartIndex, setMasonryStartIndex] = useState(0);

  const openMasonry = useCallback((index: number) => {
    setMasonryStartIndex(index);
    setMasonryOpen(true);
  }, []);

  const closeMasonry = useCallback(() => {
    setMasonryOpen(false);
  }, []);

  if (!images.length) return null;

  return (
    <>
      {/* Desktop (md+): Split preview layout */}
      <div className="hidden md:block">
        <DesktopPreview
          images={images}
          onImageClick={openMasonry}
          onShowAll={() => openMasonry(0)}
        />
      </div>

      {/* Mobile (<md): Horizontal carousel */}
      <div className="md:hidden">
        <MobileCarousel images={images} onImageClick={openMasonry} />
      </div>

      {/* Masonry Gallery overlay (both viewports) */}
      {masonryOpen && (
        <MasonryView items={images} title={title} onClose={closeMasonry} />
      )}
    </>
  );
}

export default ImageGallery;
