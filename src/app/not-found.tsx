import Link from "next/link";
import "@/styles/globals.css";
import { notFound as nfStr } from "@/lib/strings";

export default function NotFound() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-bg to-white relative overflow-hidden px-4">
            {/* Background blur orbs */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/50 blur-3xl" />
                <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/30 blur-3xl" />
            </div>

            <section className="relative w-full max-w-md p-8 sm:p-10 text-center transition duration-200">
                <p className="text-xs uppercase tracking-[0.35em] text-brand-soft font-semibold">
                    {nfStr.statusCode}
                </p>
                <h1 className="mt-4 text-2xl font-extrabold text-brand-text sm:text-3xl tracking-tight leading-tight">
                    {nfStr.heading.split("\n")[0]}
                    <br />
                    <span className="text-pink-600 mt-1 block">
                        {nfStr.heading.split("\n")[1]}
                    </span>
                </h1>
                <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-brand-muted">
                    {nfStr.body}
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <Link
                        href="/"
                        className="inline-flex items-center justify-center rounded-xl bg-pink-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700"
                    >
                        {nfStr.backButton}
                    </Link>
                </div>
            </section>
        </div>
    );
}
