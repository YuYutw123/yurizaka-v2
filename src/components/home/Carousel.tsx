"use client"
import React from "react";
import Autoplay from "embla-carousel-autoplay";
import { useRef } from "react";
import { Carousel as MantineCarousel } from "@mantine/carousel";
import { Card, Image, Anchor } from "@mantine/core";
import "@mantine/carousel/styles.css";
import type { CarouselDisplay } from "@/types/carousel";

type CarouselProps = {
	items?: CarouselDisplay[];
};

const Carousel: React.FC<CarouselProps> = ({ items = [] }) => {
	const autoplay = useRef(Autoplay({ delay: 5000 }));

	if (!items || items.length === 0) return null;

	const slides = items.map((item, index) => (
		<MantineCarousel.Slide key={item.id}>
			<Card shadow="sm" padding={0} className="w-full h-full p-0 border-0" radius={0}>
				<Anchor href={item.link_to} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-full h-full">
                    <Image
                        src={item.image_url || ""}
                        alt={item.title}
                        // 第一張是首頁的最大元素（LCP），優先下載；其他張延後到需要時
                        fetchPriority={index === 0 ? "high" : "low"}
                        loading={index === 0 ? "eager" : "lazy"}
                        className="h-full object-center mx-auto"
                        fit="cover"
                        w="auto"
                        radius={0}
                    />
                </Anchor>
			</Card>
		</MantineCarousel.Slide>
	));

	const canAutoplay = items.length > 1;

	return (
		<div className="w-full aspect-[107/50] h-[200px] md:h-[450px]">
			<MantineCarousel
				slideSize="100%"
				height="100%"
				withIndicators={canAutoplay}
				withControls={canAutoplay}
				controlSize={24}
				className="h-full"
				plugins={canAutoplay ? [autoplay.current] : []}
				emblaOptions={{
					loop: canAutoplay,
					dragFree: false,
					align: "center",
					watchDrag: canAutoplay,
				}}
				onMouseEnter={() => {
					if (canAutoplay) {
						autoplay.current?.stop();
					}
				}}
				onMouseLeave={() => {
					if (canAutoplay) {
						autoplay.current?.play();
					}
				}}
			>
				{slides}
			</MantineCarousel>
		</div>
	);
};

export default Carousel;
