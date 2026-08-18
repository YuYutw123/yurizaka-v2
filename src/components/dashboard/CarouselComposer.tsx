"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Carousel } from "@/types/carousel";
import { dashboard as dashStr } from "@/lib/strings";

interface CarouselComposerProps {
    carousel?: Carousel | null;
    redirectAfterSave?: string;
}

export default function CarouselComposer({
    carousel,
    redirectAfterSave = "/dashboard/carousels",
}: CarouselComposerProps) {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [formKey, setFormKey] = useState("new");
    const [imageUrl, setImageUrl] = useState<string>(carousel?.image_url ?? "");
    const [imageAssetId, setImageAssetId] = useState<string>(carousel?.image_asset_id ?? "");
    const [uploadingImage, setUploadingImage] = useState(false);
    const [isDragActive, setIsDragActive] = useState(false);

    useEffect(() => {
        setFormKey(carousel?.id ?? "new");
        setImageUrl(carousel?.image_url ?? "");
        setImageAssetId(carousel?.image_asset_id ?? "");
    }, [carousel]);

    async function handleImageUpload(file: File) {
        const maxBytes = 10 * 1024 * 1024;
        if (file.size > maxBytes) {
            setError(dashStr.carouselComposer.imageTooLarge);
            return;
        }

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
                throw new Error(payload?.message || dashStr.carouselComposer.imageUploadFailed);
            }

            const payload2 = (await res.json()) as { url?: string };
            if (!payload2?.url) throw new Error(dashStr.carouselComposer.imageUploadFailed);
            setImageUrl(payload2.url);
        } catch (err) {
            const message = err instanceof Error ? (err instanceof Error ? err.message : String(err)) : dashStr.carouselComposer.imageUploadFailed;
            setError(message);
        } finally {
            setUploadingImage(false);
        }
    }

    async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) return;
        await handleImageUpload(file);
        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        event.stopPropagation();
        setIsDragActive(true);
    }

    function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        event.stopPropagation();
        setIsDragActive(false);
    }

    async function handleDrop(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        event.stopPropagation();
        setIsDragActive(false);

        const file = event.dataTransfer.files?.[0];
        if (!file) return;
        await handleImageUpload(file);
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

        const rawImageUrl = (formData.get("image_url") as string) ?? "";
        const rawImageAssetId = (formData.get("image_asset_id") as string) ?? "";

        const payload = {
            title: (formData.get("title") as string) ?? "",
            link_to: (formData.get("link_to") as string) ?? "",
            image_url: rawImageUrl.trim().length > 0 ? rawImageUrl.trim() : null,
            image_asset_id: rawImageAssetId.trim().length > 0 ? rawImageAssetId.trim() : null,
            tags,
        };

        const isEditing = Boolean(carousel?.id);
        const endpoint = isEditing
            ? `/api/carousels/${carousel!.id}`
            : "/api/carousels";
        const method = isEditing ? "PUT" : "POST";

        const res = await fetch(endpoint, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        setLoading(false);

        if (!res.ok) {
            setError(isEditing ? dashStr.carouselComposer.updateFailed : dashStr.carouselComposer.saveFailed);
            return;
        }

        router.refresh();
        if (redirectAfterSave) {
            router.push(redirectAfterSave);
        }
    }

    return (
        <form key={formKey} onSubmit={handleSubmit} className="mt-4 space-y-6 text-sm">
            <section className="rounded-2xl border border-[#f3d5e4] bg-white p-4 md:p-6 shadow-sm">
                <h3 className="mb-4 text-base font-semibold text-[#2d1c26]">{dashStr.carouselComposer.basicInfo}</h3>
                <div className="grid gap-4 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.carouselComposer.title}
                        <input
                            name="title"
                            defaultValue={carousel?.title ?? ""}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                            required
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.carouselComposer.link}
                        <input
                            name="link_to"
                            defaultValue={carousel?.link_to ?? ""}
                            placeholder={dashStr.carouselComposer.linkPlaceholder}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.carouselComposer.imageUrl}
                        <input
                            name="image_url"
                            value={imageUrl}
                            onChange={(event) => setImageUrl(event.target.value)}
                            placeholder="https://..."
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                    <div className="flex flex-col gap-2 text-[#6b5462] md:col-span-2">
                        <div
                            className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition ${
                                isDragActive
                                    ? "border-pink-400 bg-pink-50/50"
                                    : "border-[#f3d5e4] bg-white"
                            }`}
                            onDragEnter={handleDragEnter}
                            onDragOver={handleDragEnter}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            role="button"
                            tabIndex={0}
                            onClick={() => fileInputRef.current?.click()}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                            <p className="text-sm font-medium text-[#2d1c26]">
                                {uploadingImage ? dashStr.carouselComposer.uploading : dashStr.carouselComposer.uploadDrag}
                            </p>
                            <span className="text-xs text-[#8c7382]">{dashStr.carouselComposer.uploadHint}</span>
                        </div>
                        {imageUrl && (
                            <div className="overflow-hidden rounded-lg border border-[#f3d5e4] bg-pink-50">
                                <img src={imageUrl} alt="Carousel preview" className="h-80 w-full object-cover" />
                            </div>
                        )}
                    </div>
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.carouselComposer.assetId}
                        <input
                            name="image_asset_id"
                            value={imageAssetId}
                            onChange={(event) => setImageAssetId(event.target.value)}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-[#6b5462] md:col-span-2">
                        {dashStr.carouselComposer.tags}
                        <input
                            name="tags"
                            defaultValue={carousel?.tags.join(", ") ?? ""}
                            className="rounded-lg border border-[#f3d5e4] px-3 py-2"
                        />
                    </label>
                </div>
            </section>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="flex flex-wrap gap-3">
                <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-pink-500 px-4 py-2 text-white hover:bg-pink-600 disabled:opacity-60"
                >
                    {loading ? dashStr.carouselComposer.saving : carousel ? dashStr.carouselComposer.update : dashStr.carouselComposer.save}
                </button>
                <Link
                    href="/dashboard/carousels"
                    className="rounded-lg border border-[#f3d5e4] px-4 py-2 text-[#6b5462] hover:bg-pink-50"
                >
                    {dashStr.carouselComposer.back}
                </Link>
            </div>
        </form>
    );
}
