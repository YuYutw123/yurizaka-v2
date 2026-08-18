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
	const autoplay = useRef(Autoplay({ delay: 2000 }));

	if (!items || items.length === 0) return null;

	const slides = items.map((item) => (
		<MantineCarousel.Slide key={item.id}>
			<Card shadow="sm" className="w-full h-full flex flex-col overflow-hidden" radius={0}>
				<Card.Section className="flex-1 min-h-0 overflow-hidden">
					<Anchor href={item.link_to} target="_blank" rel="noopener noreferrer">
						<Image
							src={item.image_url || ""}
							alt={item.title}
							className="w-full h-full"
							fit="contain"
							radius={0}
						/>
					</Anchor>
				</Card.Section>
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
