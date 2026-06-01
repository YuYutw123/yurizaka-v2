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
        .select("*")
        .eq("id", id)
        .is("deleted_at", null)
        .single();

    if (error || !book) {
        notFound();
    }

    return <BookForm book={book} />;
}
