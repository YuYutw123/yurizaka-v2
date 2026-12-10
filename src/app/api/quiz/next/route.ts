import { NextResponse } from "next/server";
import { listQuizBooks } from "@/lib/repositories/quizRepository";
import { nextStep } from "@/lib/quiz/engine";
import { parseQuizRequest } from "@/lib/quiz/request";
import { apiErrors as apiStr } from "@/lib/strings";

export const dynamic = "force-dynamic";

/** 無狀態：前端每次送出到目前為止的所有回答，伺服器重播後回傳下一題或猜測結果 */
export async function POST(request: Request) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: apiStr.invalidFormData }, { status: 400 });
    }

    const parsed = parseQuizRequest(body);
    if (!parsed) {
        return NextResponse.json({ error: apiStr.invalidFormData }, { status: 400 });
    }

    try {
        const books = await listQuizBooks();
        return NextResponse.json(nextStep(books, parsed));
    } catch (error) {
        console.error("[POST /api/quiz/next]", error);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
