import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { Carousel, CarouselDisplay, CarouselInput } from "@/types/carousel";

type CarouselRow = {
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
};

function mapCarousel(row: CarouselRow): Carousel {
    return {
        id: row.id,
        created_at: row.created_at,
        updated_at: row.updated_at,
        deleted_at: row.deleted_at,
        sort_order: row.sort_order ?? null,
        title: row.title,
        image_url: row.image_url,
        image_asset_id: row.image_asset_id,
        link_to: row.link_to,
        tags: row.tags || [],
    };
}

function mapCarouselToDisplay(carousel: Carousel): CarouselDisplay {
    return {
        id: carousel.id,
        title: carousel.title,
        image_url: carousel.image_url,
        link_to: carousel.link_to,
        tags: carousel.tags,
        sort_order: carousel.sort_order ?? null,
    };
}

export async function listCarousels(): Promise<CarouselDisplay[]> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("carousels")
        .select("*")
        .is("deleted_at", null)
        .order("sort_order", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
    
    if (error) throw new Error(`Failed to fetch carousels: ${error.message}`);
    
    return (data ?? []).map((row) => 
        mapCarouselToDisplay(mapCarousel(row as CarouselRow))
    );
}

export async function getCarouselById(id: string): Promise<Carousel | null> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("carousels")
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .single();
    
    if (error) {
        if (error.code === "PGRST116") return null;
        throw new Error(`Failed to fetch carousel: ${error.message}`);
    }
    
    return data ? mapCarousel(data as CarouselRow) : null;
}

export async function createCarousel(input: CarouselInput): Promise<Carousel> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("carousels")
        .insert([input])
        .select()
        .single();
    
    if (error) throw new Error(`Failed to create carousel: ${error.message}`);
    
    return mapCarousel(data as CarouselRow);
}

export async function updateCarousel(id: string, input: Partial<CarouselInput>): Promise<Carousel> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("carousels")
        .update(input)
        .eq("id", id)
        .select()
        .single();
    
    if (error) throw new Error(`Failed to update carousel: ${error.message}`);
    
    return mapCarousel(data as CarouselRow);
}

export async function deleteCarousel(id: string): Promise<void> {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
        .from("carousels")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
    
    if (error) throw new Error(`Failed to delete carousel: ${error.message}`);
}

export async function reorderCarousels(orderedIds: string[]): Promise<void> {
    const supabase = getSupabaseAdmin();
    const updates = orderedIds.map((id, index) => ({ id, sort_order: index }));

    const results = await Promise.all(
        updates.map((row) =>
            supabase
                .from("carousels")
                .update({ sort_order: row.sort_order })
                .eq("id", row.id)
        )
    );

    const failed = results.find((res) => res.error);
    if (failed?.error) {
        throw new Error(`Failed to reorder carousels: ${failed.error.message}`);
    }
}
