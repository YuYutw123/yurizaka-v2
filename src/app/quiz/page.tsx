import { buildMetadata } from "@/lib/seo";
import { QUIZ_URL } from "@/lib/quizHost";
import QuizGame from "@/components/quiz/QuizGame";
import { quiz as quizStr } from "@/lib/strings";

// canonical 指向測驗站網域，主站的 /quiz 會永久轉址過去（見 lib/quizHost.ts）
export const metadata = buildMetadata({
    title: quizStr.title,
    description: quizStr.metaDescription,
    path: QUIZ_URL,
});

export default function QuizPage() {
    return (
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-10 sm:px-6">
            <QuizGame />
        </main>
    );
}
