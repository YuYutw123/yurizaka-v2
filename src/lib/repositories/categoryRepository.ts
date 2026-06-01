import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

type CategoryRow = {
    id: string;
    name: string | null;
};

export async function listCategories() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("categories").select("id, name").order("name", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as CategoryRow[];
}
