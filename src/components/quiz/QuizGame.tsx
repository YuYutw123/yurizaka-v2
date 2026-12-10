"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { SITE_URL } from "@/lib/seo";
import { QUIZ_ANSWERS, type AnsweredQuestion, type QuizAnswer, type QuizStep } from "@/lib/quiz/types";
import { quiz as quizStr, site } from "@/lib/strings";

type Phase = "intro" | "playing" | "won";

async function requestStep(answers: AnsweredQuestion[], rejectedBookIds: string[]): Promise<QuizStep> {
    const res = await fetch("/api/quiz/next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, rejectedBookIds }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as QuizStep;
}

export default function QuizGame() {
    const [phase, setPhase] = useState<Phase>("intro");
    const [step, setStep] = useState<QuizStep | null>(null);
    const [answers, setAnswers] = useState<AnsweredQuestion[]>([]);
    const [rejected, setRejected] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    // 每次都把「到目前為止的全部回答」送給伺服器重播，伺服器不保存遊戲狀態
    async function advance(nextAnswers: AnsweredQuestion[], nextRejected: string[]) {
        setLoading(true);
        setError(false);
        try {
            const nextStepResult = await requestStep(nextAnswers, nextRejected);
            setAnswers(nextAnswers);
            setRejected(nextRejected);
            setStep(nextStepResult);
            setPhase("playing");
        } catch {
            setError(true);
        } finally {
            setLoading(false);
        }
    }

    const start = () => advance([], []);
    const restart = () => {
        setPhase("intro");
        setStep(null);
        setAnswers([]);
        setRejected([]);
        setError(false);
    };
    const answer = (value: QuizAnswer) => {
        if (step?.status !== "question") return;
        void advance([...answers, { questionId: step.question.id, answer: value }], rejected);
    };
    const rejectGuess = () => {
        if (step?.status !== "guess") return;
        void advance(answers, [...rejected, step.guess.id]);
    };

    return (
        <div className="flex flex-1 flex-col gap-6">
            <header className="flex items-center justify-between text-sm">
                <span className="font-bold text-[#2d1c26]">{quizStr.title}</span>
                <a href={SITE_URL} className="text-[#6b5462] hover:text-pink-700 hover:underline">
                    {quizStr.backToSite}
                </a>
            </header>

            <section className="flex flex-1 flex-col justify-center gap-6 rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-sm sm:p-8">
                {phase === "intro" && (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h1 className="text-2xl font-bold text-[#2d1c26]">{quizStr.heroTitle}</h1>
                        <p className="text-[#6b5462]">{quizStr.heroDesc}</p>
                        <Button variant="primary" size="md" loading={loading} onClick={start}>
                            {quizStr.start}
                        </Button>
                    </div>
                )}

                {phase === "playing" && step?.status === "question" && (
                    <div className="flex flex-col gap-6">
                        <p className="text-xs text-[#a48a99]">{quizStr.progress(step.asked, step.maxQuestions)}</p>
                        <h2 className="text-xl font-bold text-[#2d1c26]">{step.question.text}</h2>
                        <div className="grid gap-2 sm:grid-cols-5">
                            {QUIZ_ANSWERS.map((value) => (
                                <Button
                                    key={value}
                                    variant={value === "yes" ? "primary" : "secondary"}
                                    size="md"
                                    disabled={loading}
                                    onClick={() => answer(value)}
                                >
                                    {quizStr.answers[value]}
                                </Button>
                            ))}
                        </div>
                    </div>
                )}

                {phase === "playing" && step?.status === "guess" && (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h2 className="text-xl font-bold text-[#2d1c26]">{quizStr.guess.title}</h2>
                        {step.guess.imageUrl && (
                            // 封面來源網域不固定，這裡不經 next/image
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={step.guess.imageUrl} alt={step.guess.title} className="h-56 rounded-xl border border-[#f3d5e4] object-cover" />
                        )}
                        <p className="text-lg font-bold text-pink-700">{step.guess.title}</p>
                        <p className="text-sm text-[#6b5462]">
                            {[step.guess.author && quizStr.guess.byAuthor(step.guess.author), step.guess.publisher && quizStr.guess.byPublisher(step.guess.publisher)]
                                .filter(Boolean)
                                .join("　")}
                        </p>
                        <div className="flex gap-2">
                            <Button variant="primary" size="md" onClick={() => setPhase("won")} disabled={loading}>
                                {quizStr.guess.correct}
                            </Button>
                            <Button size="md" loading={loading} onClick={rejectGuess}>
                                {quizStr.guess.wrong}
                            </Button>
                        </div>
                    </div>
                )}

                {phase === "playing" && step?.status === "giveup" && (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h2 className="text-xl font-bold text-[#2d1c26]">{quizStr.giveup.title}</h2>
                        <p className="text-[#6b5462]">{quizStr.giveup.desc}</p>
                        <Button variant="primary" size="md" onClick={restart}>
                            {quizStr.restart}
                        </Button>
                    </div>
                )}

                {phase === "won" && step?.status === "guess" && (
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h2 className="text-xl font-bold text-[#2d1c26]">{quizStr.win.title}</h2>
                        <p className="text-[#6b5462]">{quizStr.win.desc}</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {step.guess.path && (
                                <Button variant="primary" size="md" href={`${SITE_URL}${step.guess.path}`}>
                                    {quizStr.guess.viewBook}
                                </Button>
                            )}
                            <Button size="md" onClick={restart}>
                                {quizStr.restart}
                            </Button>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="flex flex-col items-center gap-2 text-center" role="alert">
                        <p className="text-sm text-rose-600">{quizStr.loadFailed}</p>
                        <Button size="sm" loading={loading} onClick={() => advance(answers, rejected)}>
                            {quizStr.retry}
                        </Button>
                    </div>
                )}
            </section>

            <p className="text-center text-xs text-[#a48a99]">{site.name}</p>
        </div>
    );
}
