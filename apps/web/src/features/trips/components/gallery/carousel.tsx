import { useCallback, useEffect, useState } from "react";
import {
	Carousel,
	type CarouselApi,
	CarouselContent,
	CarouselItem,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
export interface CarouselItemData {
	id: string | number;
	src: string;
	alt?: string;
}
export interface CarouselThumbnailProps {
	item: CarouselItemData;
	index: number;
	isActive: boolean;
}
export interface CarouselSlideProps {
	item: CarouselItemData;
	index: number;
}
export interface DynamicCarouselProps {
	items: CarouselItemData[];
	mainAspect?: string;
	thumbAspect?: string;
	thumbsPerView?: number;
	renderSlide?: (props: CarouselSlideProps) => React.ReactNode;
	renderThumbnail?: (props: CarouselThumbnailProps) => React.ReactNode;
	className?: string;
}
export function Gallery({
	items,
	mainAspect = "aspect-video",
	thumbAspect = "aspect-square",
	thumbsPerView = 5,
	renderSlide,
	renderThumbnail,
	className,
}: DynamicCarouselProps) {
	const [mainApi, setMainApi] = useState<CarouselApi>();
	const [thumbApi, setThumbApi] = useState<CarouselApi>();
	const [selectedIndex, setSelectedIndex] = useState(0);
	const onThumbClick = useCallback(
		(index: number) => {
			if (!mainApi || !thumbApi) return;
			mainApi.scrollTo(index);
		},
		[mainApi, thumbApi],
	);
	const onSelect = useCallback(() => {
		if (!mainApi || !thumbApi) return;
		const index = mainApi.selectedScrollSnap();
		setSelectedIndex(index);
		thumbApi.scrollTo(index);
	}, [mainApi, thumbApi]);
	useEffect(() => {
		if (!mainApi) return;
		onSelect();
		mainApi.on("select", onSelect);
		mainApi.on("reInit", onSelect);
		return () => {
			mainApi.off("select", onSelect);
			mainApi.off("reInit", onSelect);
		};
	}, [mainApi, onSelect]);
	const thumbBasis = `basis-1/${thumbsPerView}`;
	return (
		<div className={cn("flex w-full flex-col gap-3", className)}>
			{" "}
			{/* Main Carousel */}{" "}
			<Carousel setApi={setMainApi} className="w-full">
				{" "}
				<CarouselContent>
					{" "}
					{items.map((item, index) => (
						<CarouselItem key={item.id}>
							{" "}
							{renderSlide ? (
								renderSlide({ item, index })
							) : (
								<div
									className={cn(
										"relative overflow-hidden rounded-xl bg-muted",
										mainAspect,
									)}
								>
									{" "}
									<img
										src={item.src}
										alt={item.alt ?? `Slide ${index + 1}`}
										className="h-full w-full object-cover"
									/>{" "}
								</div>
							)}{" "}
						</CarouselItem>
					))}{" "}
				</CarouselContent>{" "}
			</Carousel>{" "}
			{/* Thumbnail Carousel */}{" "}
			<Carousel
				setApi={setThumbApi}
				opts={{ containScroll: "keepSnaps", dragFree: true }}
				className="w-full"
			>
				{" "}
				<CarouselContent className="-ml-2 flex-row">
					{" "}
					{items.map((item, index) => (
						<CarouselItem
							key={item.id}
							className={cn("cursor-pointer pl-2", thumbBasis, "sm:basis-1/6")}
							onClick={() => onThumbClick(index)}
						>
							{" "}
							{renderThumbnail ? (
								renderThumbnail({
									item,
									index,
									isActive: index === selectedIndex,
								})
							) : (
								<div
									className={cn(
										"relative overflow-hidden rounded-lg border-2 transition-all",
										thumbAspect,
										index === selectedIndex
											? "border-primary opacity-100"
											: "border-transparent opacity-40 hover:opacity-70",
									)}
								>
									{" "}
									<img
										src={item.src}
										alt={item.alt ?? `Thumb ${index + 1}`}
										className="h-full w-full object-cover"
									/>{" "}
								</div>
							)}{" "}
						</CarouselItem>
					))}{" "}
				</CarouselContent>{" "}
			</Carousel>{" "}
		</div>
	);
}
