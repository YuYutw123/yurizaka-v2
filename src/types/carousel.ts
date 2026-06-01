export interface Carousel {
    id: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    sort_order: number | null;
    title: string;
    image_url: string | null;
    image_asset_id: string | null;
    link_to: string;
    tags: string[];
}

export type CarouselInput = Omit<Carousel, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;

export type CarouselDisplay = Pick<Carousel, 'id' | 'title' | 'image_url' | 'link_to' | 'tags' | 'sort_order'>;
