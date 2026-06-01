import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "@/styles/globals.css";
import { notFound as nfStr } from "@/lib/strings";

export default function NotFound() {
    return (
        <div className="flex min-h-screen flex-col overflow-clip bg-white text-pale-900">
            <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
                <section className="w-full rounded-md border-b-2 border-pale-300 bg-white px-6 py-10 text-center shadow-[0_1px_2px_0_theme(colors.pale.400/0.45)] sm:px-10">
                    <p className="text-xs uppercase tracking-[0.35em] text-pale-500">{nfStr.statusCode}</p>
                    <h1 className="mt-3 text-3xl font-semibold text-pale-900 sm:text-4xl">{nfStr.heading.split("\n")[0]} <br/>{nfStr.heading.split("\n")[1]}</h1>
                    <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-pale-600 sm:text-base">
                        {nfStr.body}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/"
                            className="rounded-md border border-pale-800 bg-pale-800 px-5 py-2 text-sm text-white transition duration-200 hover:opacity-90"
                        >
                            {nfStr.backButton}
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
