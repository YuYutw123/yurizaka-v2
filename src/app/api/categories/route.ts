import { NextResponse } from "next/server";
import { listCategories } from "@/lib/repositories/categoryRepository";

export async function GET() {
    const data = await listCategories();
    return NextResponse.json(data.map((r) => ({ id: r.id, name: r.name ?? "" })));
}
