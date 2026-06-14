import { SupabaseClient } from "@supabase/supabase-js";

export async function syncBookTypes(supabase: SupabaseClient, bookId: string, typeNames: string[]) {
    // 1. Delete old
    await supabase.from("book_types").delete().eq("book_id", bookId);

    if (!typeNames || !Array.isArray(typeNames) || typeNames.length === 0) return;

    // 2. Query existing types
    const { data: existingTypes } = await supabase
        .from("types")
        .select("id, name")
        .in("name", typeNames);

    const existingNames = new Set(existingTypes?.map(t => t.name) || []);
    const newNames = typeNames.filter(name => !existingNames.has(name));

    // 3. Insert new types
    let allTypeIds = existingTypes?.map(t => t.id) || [];
    if (newNames.length > 0) {
        const { data: newTypes } = await supabase
            .from("types")
            .insert(newNames.map(name => ({ name })))
            .select("id");
        if (newTypes) {
            allTypeIds = [...allTypeIds, ...newTypes.map(t => t.id)];
        }
    }

    // 4. Insert into book_types
    if (allTypeIds.length > 0) {
        await supabase
            .from("book_types")
            .insert(allTypeIds.map(type_id => ({ book_id: bookId, type_id })));
    }
}

