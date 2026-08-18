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

    if (error || !book) {
        notFound();
    }

    if (book.book_types) {
        book.types = book.book_types.map((bt: any) => (bt.types as any)?.name).filter(Boolean);
    }

    return <BookForm book={book} />;
}
