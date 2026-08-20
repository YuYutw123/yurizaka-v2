/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import BookForm from "@/components/dashboard/BookForm";

export default async function EditBookPage(
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const supabase = getSupabaseAdmin();

    const { data: book, error } = await supabase
        .from("books")
        .select(`
            *,
            book_types(types(name))
        `)
        .eq("id", id)
        .is("deleted_at", null)
        .single();

    if (error) {
        console.error("Fetch book error:", error);
    }

    if (error || !book) {
        notFound();
    }

    // Safely fetch series if series_id exists
    if (book.series_id) {
        const { data: seriesData, error: seriesError } = await supabase
            .from("series")
            .select("name")
            .eq("id", book.series_id)
            .single();
            
        if (!seriesError && seriesData) {
            book.series = seriesData;
        } else if (seriesError) {
            console.log("[DEBUG] Fetch series error details:", JSON.stringify(seriesError, null, 2));
        }
    }

    if (book.book_types) {
        book.types = book.book_types.map((bt: any) => (bt.types as any)?.name).filter(Boolean);
    }
    
    if (book.series) {
        book.series_name = book.series.name;
    }

    return <BookForm book={book} />;
}
