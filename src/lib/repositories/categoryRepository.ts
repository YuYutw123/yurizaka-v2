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

export async function ensureCategory(name: string): Promise<string> {
    const supabase = getSupabaseAdmin();
    const { data: existing, error: findError } = await supabase
        .from("categories")
        .select("id")
        .eq("name", name)
        .maybeSingle();

    if (findError) throw new Error(findError.message);
    if (existing) return existing.id;

    const { data: newCategory, error: insertError } = await supabase
        .from("categories")
        .insert({ name })
        .select("id")
        .single();

    if (insertError) throw new Error(insertError.message);
    return newCategory.id;
}
