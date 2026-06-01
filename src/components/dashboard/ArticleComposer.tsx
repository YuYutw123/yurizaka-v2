"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Select } from "@mantine/core";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Article } from "@/types/article";
import MarkdownRenderer from "@/components/posts/Markdown";
import markdownStyles from "@/styles/markdown.module.css";
import { dashboard as dashStr } from "@/lib/strings";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

interface ArticleComposerProps {
    article?: Article | null;
    redirectAfterSave?: string;
}

export default function ArticleComposer({ article, redirectAfterSave = "/dashboard/blog" }: ArticleComposerProps) {
    const router = useRouter();
    const editorWrapRef = useRef<HTMLDivElement | null>(null);
    const [markdown, setMarkdown] = useState<string>(dashStr.composer.defaultContent);
    const [loading, setLoading] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [error, setError] = useState("");
    const [formKey, setFormKey] = useState("new");
    const [showPreview, setShowPreview] = useState(false);
    const [categories, setCategories] = useState<{ value: string; label: string }[]>([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

    useEffect(() => {
        setFormKey(article?.id ?? "new");
        setMarkdown(article?.content ?? dashStr.composer.defaultContent);
        setSelectedCategoryId(article?.categoryId ?? null);
    }, [article]);

    useEffect(() => {
        let mounted = true;
        fetch("/api/categories")
            .then((r) => r.json())
            .then((data) => {
                if (!mounted) return;
                const opts = (data ?? []).map((c: any) => ({ value: c.id, label: c.name }));
                setCategories(opts);
            })
            .catch(() => {
                /* ignore */
            });
        return () => {
            mounted = false;
        };
    }, []);

    // 粗略移除部分 Markdown/HTML 標記以擷取純文字
    function extractPlainText(md: string) {
        return md
            .replace(/<[^>]*>/g, "") // 移除 HTML 標記
            .replace(/```[\s\S]*?```/g, "") // 移除程式碼區塊
            .replace(/`[^`]*`/g, "") // 行內程式碼
            .replace(/!\[[^\]]*\]\([^)]+\)/g, "") // 圖片
            .replace(/\[[^\]]*\]\([^)]+\)/g, "") // 連結
            .replace(/(^|\n)\s*#{1,6}\s+/g, "") // 標題
            .replace(/[*_~`>#-]+/g, "") // 強調/列表/區塊等符號
            .replace(/\n{2,}/g, "\n") // 多行換行壓成一行
            .trim();
    }

    function takeFirstChars(text: string, len = 100) {
        const trimmed = text.trim();
        if (trimmed.length <= len) return trimmed;
        return trimmed.slice(0, len) + "…";
    }

    function insertMarkdownAtCursor(textarea: HTMLTextAreaElement, snippet: string) {
        const current = textarea.value ?? "";
        const start = typeof textarea.selectionStart === "number" ? textarea.selectionStart : current.length;
        const end = typeof textarea.selectionEnd === "number" ? textarea.selectionEnd : current.length;

        const next = current.slice(0, start) + snippet + current.slice(end);
        const nextCaret = start + snippet.length;

        setMarkdown(next);

        // Try to restore caret position after state update.
        setTimeout(() => {
            try {
                textarea.focus();
                textarea.setSelectionRange(nextCaret, nextCaret);
            } catch {
                // ignore
            }
        }, 0);
    }

    async function handlePasteUpload(event: React.ClipboardEvent) {
        const items = event.clipboardData?.items;
        if (!items || items.length === 0) return;

        const imageItem = Array.from(items).find((it) => it.kind === "file" && it.type.startsWith("image/"));
        if (!imageItem) return;

        const file = imageItem.getAsFile();
        if (!file) return;

        // Prevent the default paste behavior (which may insert nothing or raw data)
        event.preventDefault();

        if (uploadingImage) return;
        setUploadingImage(true);
        setError("");

        try {
            const body = new FormData();
            body.append("file", file, file.name || "image");

            const res = await fetch("/api/uploads/image", {
                method: "POST",
                body,
            });

            if (!res.ok) {
                const payload = await res.json().catch(() => null);
                throw new Error(payload?.message || dashStr.composer.imageUploadFailed);
            }

            const payload2 = (await res.json()) as { url: string };
            const url = payload2?.url;
            if (!url) throw new Error(dashStr.composer.imageUploadFailed);

            const baseName = (file.name || "image").replace(/\.[^.]+$/, "");
            const alt = baseName || "image";
            const safeAlt = alt.replace(/\]/g, "\\]");
            const snippet = `![${safeAlt}](${url})`;

            const target = event.target;
            const textarea =
                target instanceof HTMLTextAreaElement
                    ? target
                    : editorWrapRef.current?.querySelector("textarea");
            if (!textarea) throw new Error(dashStr.composer.editorNotFound);
            insertMarkdownAtCursor(textarea, snippet);
        } catch (e) {
            const msg = e instanceof Error ? e.message : dashStr.composer.imageUploadFailed;
            setError(msg);
        } finally {
            setUploadingImage(false);
        }
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setError("");

        const formData = new FormData(event.currentTarget);
        const tags = (formData.get("tags") as string)
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean);
        const rawSlug = (formData.get("slug") as string) ?? "";
        const rawPassword = (formData.get("password") as string) ?? "";
        const normalizedPassword = rawPassword.trim().length > 0 ? rawPassword : null;
        const rawType = (formData.get("type") as string) ?? "";
        const normalizedType = rawType.trim().length > 0 ? rawType.trim() : null;

        // 若 description 空白，從 markdown 擷取前 100 字
        const rawDescription = (formData.get("description") as string) ?? "";
        const description =
            rawDescription.trim().length > 0
                ? rawDescription
                : takeFirstChars(extractPlainText(markdown), 100);

        const isEditing = Boolean(article?.id);
        const endpoint = isEditing ? `/api/articles/${article!.id}` : "/api/articles";
        const method = isEditing ? "PUT" : "POST";

        const categoryId = (formData.get("categoryId") as string) ?? null;

        const res = await fetch(endpoint, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: formData.get("title"),
                description, // 使用計算後的摘要
                content: markdown,
                markdown,
                thumbnail: formData.get("thumbnail"),
                date: formData.get("date"),
                readTime: formData.get("readTime"),
                categoryId,
                type: normalizedType,
                tags,
                slug: rawSlug || undefined,
                status: (formData.get("status") as string) ?? "draft",
                password: normalizedPassword,
            }),
        });

        setLoading(false);
        if (!res.ok) {
            try {
                const errData = await res.json();
                setError(errData.message || (isEditing ? dashStr.composer.updateFailed : dashStr.composer.saveFailed));
            } catch {
                setError(isEditing ? dashStr.composer.updateFailed : dashStr.composer.saveFailed);
            }
            return;
        }

        if (!isEditing) {
            (event.target as HTMLFormElement).reset();
            setMarkdown(dashStr.composer.defaultContent);
        }

        router.refresh();
        if (redirectAfterSave) {
            router.push(redirectAfterSave);
        }
    }

    return (
        <form key={formKey} onSubmit={handleSubmit} className="mt-4 space-y-6 text-sm">
            <section className="rounded-2xl border border-[#f3d5e4] bg-white p-4 md:p-6 shadow-sm">
                <h3 className="mb-4 text-base font-semibold text-[#2d1c26]">{dashStr.composer.basicInfo}</h3>
                <div className="grid gap-4 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.title}
                        <input name="title" defaultValue={article?.title} className="rounded-lg border border-[#f3d5e4] px-3 py-2" required />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.date}
                        <input type="date" name="date" defaultValue={article?.date?.slice(0, 10)} className="rounded-lg border border-[#f3d5e4] px-3 py-2" required />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.readTime}
                        <input
                            name="readTime"
                            defaultValue={article?.readTime ?? ""}
                            placeholder="7 min"
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.category}
                        <Select
                            name="categoryId"
                            data={categories}
                            placeholder={dashStr.composer.categoryPlaceholder}
                            searchable
                            clearable
                            value={selectedCategoryId ?? undefined}
                            onChange={(val) => setSelectedCategoryId(val ?? null)}
                            className="w-full"
                        />
                        <input type="hidden" name="categoryId" value={selectedCategoryId ?? ""} />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.type}
                        <input
                            name="type"
                            defaultValue={article?.type ?? ""}
                            placeholder={dashStr.composer.typePlaceholder}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.composer.tags}
                        <input name="tags" defaultValue={article?.tags.join(", ")} className="rounded-lg border border-[#f3d5e4] px-3 py-2" />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.composer.thumbnail}
                        <input
                            name="thumbnail"
                            defaultValue={article?.thumbnail ?? ""}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.slugLabel}
                        <input
                            name="slug"
                            defaultValue={article?.slug ?? ""}
                            placeholder={dashStr.composer.slugPlaceholder}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                        <span className="text-xs text-[#8c7382]">
                            {dashStr.composer.slugHint}
                        </span>
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462]">
                        {dashStr.composer.publishStatus}
                        <select
                            name="status"
                            defaultValue={article?.status ?? "draft"}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        >
                            <option value="draft">{dashStr.composer.statusDraft}</option>
                            <option value="published">{dashStr.composer.statusPublished}</option>
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.composer.passwordLabel}
                        <input
                            name="password"
                            type="text"
                            defaultValue={article?.password ?? ""}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                            placeholder={dashStr.composer.passwordPlaceholder}
                        />
                    </label>
                </div>
            </section>

            <section className="rounded-2xl border border-[#f3d5e4] bg-white p-4 md:p-6 shadow-sm space-y-4">
                <h3 className="text-base font-semibold text-[#2d1c26]">{dashStr.composer.contentSection}</h3>
                <label className="flex flex-col gap-1 text-[#6b5462]">
                    {dashStr.composer.summary}
                    <textarea
                        name="description"
                        defaultValue={article?.description ?? ""}
                        rows={3}
                        className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        placeholder={dashStr.composer.summaryPlaceholder}
                    />
                </label>
                <div className="space-y-2">
                    <p className="text-sm font-medium text-[#6b5462]">{dashStr.composer.markdownContent}</p>
                    <div
                        ref={editorWrapRef}
                        onPasteCapture={handlePasteUpload}
                        className="rounded-xl border border-[#f3d5e4] bg-white shadow-sm"
                    >
                        <MDEditor
                            height={320}
                            value={markdown}
                            onChange={(val) => setMarkdown(val ?? "")}
                            preview="edit"
                            data-color-mode="light"
                        />
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setShowPreview((prev) => !prev)}
                    className="rounded-lg border border-[#e9c2d7] px-3 py-2 text-sm text-[#6b5462] cursor-pointer hover:bg-pink-100"
                >
                    {showPreview ? dashStr.composer.hidePreview : dashStr.composer.showPreview}
                </button>
                {showPreview && (
                    <div className="rounded-xl border border-[#f3d5e4] p-4">
                        <div className={`markdown ${markdownStyles.markdown} prose prose-pink max-w-none px-4 py-1`}>
                            <MarkdownRenderer content={markdown} />
                        </div>
                    </div>
                )}
            </section>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex flex-wrap gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-pink-500 px-4 py-2 text-white hover:bg-pink-600 disabled:opacity-60"
                >
                    {loading ? dashStr.composer.saving : article ? dashStr.composer.update : dashStr.composer.save}
                </button>
                <Link
                    href="/dashboard/blog"
                    className="rounded-lg border border-[#f3d5e4] px-4 py-2 text-[#6b5462] hover:bg-pink-50"
                >
                    {dashStr.composer.back}
                </Link>
                {!article && (
                    <button
                        type="button"
                        onClick={() => setMarkdown(dashStr.composer.defaultContent)}
                        className="rounded-lg border border-[#f3d5e4] px-4 py-2 text-[#6b5462] hover:bg-pink-50"
                    >
                        {dashStr.composer.reset}
                    </button>
                )}
            </div>
        </form>
    );
}