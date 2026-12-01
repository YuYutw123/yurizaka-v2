/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { bookPath } from "@/lib/bookUrl";
import { useRouter } from "next/navigation";
import { Autocomplete, Button, FileButton, TextInput, Textarea, Select, Grid, Loader, Alert, TagsInput } from "@mantine/core";
import { IconAlertCircle, IconUpload } from "@tabler/icons-react";
import { uploadImage } from "@/lib/uploadImage";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES } from "@/lib/imageSignature";
import type { BookRecord } from "@/types/book";
import { dashboard as dashStr, common as commonStr } from "@/lib/strings";

interface BookFormProps {
    book?: BookRecord | null;
    redirectAfterSave?: string;
}

export default function BookForm({ book, redirectAfterSave = "/dashboard/books" }: BookFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [uploadingCover, setUploadingCover] = useState(false);
    const [availableTypes, setAvailableTypes] = useState<string[]>([]);
    const [seriesNames, setSeriesNames] = useState<string[]>([]);
    /** 現有出版社與書籍數量，書最多的在最前面 */
    const [publishers, setPublishers] = useState<{ name: string; count: number }[]>([]);

    const [formData, setFormData] = useState<Partial<BookRecord>>({
        title: "",
        author: "",
        publisher: "",
        isbn: "",
        publish_date: "",
        publish_place: "",
        language: "",
        edition: "",
        binding: "",
        rating: "",
        status: "",
        types: [],
        image_url: "",
        description: "",
        comment: "",
        alt_titles: [],
        series_name: "",
        series_comment: "",
    });

    useEffect(() => {
        if (book) {
            setFormData({
                title: book.title || "",
                author: book.author || "",
                publisher: book.publisher || "",
                isbn: book.isbn || "",
                publish_date: book.publish_date ? new Date(book.publish_date).toISOString().split('T')[0] : "",
                publish_place: book.publish_place || "",
                language: book.language || "",
                edition: book.edition || "",
                binding: book.binding || "",
                rating: book.rating || "",
                status: book.status || "",
                types: book.types
                    ? (Array.isArray(book.types)
                        ? book.types.map(t => typeof t === "string" ? t : t.name)
                        : [])
                    : [],
                image_url: book.image_url || "",
                description: book.description || "",
                comment: book.comment || "",
                alt_titles: book.alt_titles || [],
                series_name: book.series_name || "",
                series_comment: book.series_comment || "",
            });
        }
    }, [book]);

    useEffect(() => {
        // 載入現有出版社（依書籍數量排序）供自動完成；載入失敗時仍可手動輸入
        fetch("/api/books/publishers")
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { publishers?: { name: string; count: number }[] } | null) => {
                if (data?.publishers) setPublishers(data.publishers);
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        // 載入現有系列供系列名稱自動完成；載入失敗時仍可手動輸入
        fetch("/api/series")
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { series?: { name: string }[] } | null) => {
                if (data?.series) setSeriesNames(data.series.map((s) => s.name));
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        // 載入系統現有類型供下拉選單使用
        fetch("/api/books/types")
            .then(res => res.json())
            .then(data => {
                if (data.allTypes && Array.isArray(data.allTypes)) {
                    setAvailableTypes(data.allTypes.map((t: any) => t.name));
                }
            })
            .catch(err => console.error("Failed to fetch types", err));
    }, []);

    const publisherCounts = new Map(publishers.map((p) => [p.name, p.count]));

    const handleChange = (field: keyof BookRecord, value: unknown) => {
        setFormData((prev: Partial<BookRecord>) => ({ ...prev, [field]: value }));
    };

    /** 上傳封面到 Supabase Storage（books 資料夾），成功後把網址填進封面欄位 */
    const handleCoverUpload = async (file: File | null) => {
        if (!file) return;
        setError("");
        // 先擋掉明顯過大的檔案；格式以伺服器檢查檔案內容為準
        if (file.size > MAX_IMAGE_BYTES) {
            setError(dashStr.books.coverTooLarge);
            return;
        }
        setUploadingCover(true);
        try {
            const { url } = await uploadImage(file, { scope: "books", fallbackError: dashStr.books.coverUploadFailed });
            handleChange("image_url", url);
        } catch (err) {
            setError(err instanceof Error ? err.message : dashStr.books.coverUploadFailed);
        } finally {
            setUploadingCover(false);
        }
    };



    const handleSave = async () => {
        if (!formData.title) {
            setError("Title is required");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const payload = {
                ...formData,
                // Clean empty strings for optional dates
                publish_date: formData.publish_date ? formData.publish_date : null,
            };

            const url = book ? `/api/books/${book.id}` : "/api/books";
            const method = book ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error((err as any).error || "Save failed");
            }

            router.push(redirectAfterSave);
            router.refresh();
        } catch (err: unknown) {
            setError((err instanceof Error ? err.message : String(err)) || "An error occurred while saving.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-pink-100 p-6 max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between border-b border-pink-50 pb-4">
                <h2 className="text-xl font-bold text-[#2d1c26]">
                    {book ? dashStr.books.edit : dashStr.books.addBook}
                </h2>
                <div className="flex items-center gap-2">
                    {book && (
                        <Button
                            variant="light"
                            color="pink"
                            component="a"
                            href={bookPath(book) ?? "/worklist"}
                            target="_blank"
                        >
                            {dashStr.books.viewBookPage}
                        </Button>
                    )}
                    <Button variant="default" onClick={() => router.push(redirectAfterSave)} disabled={loading}>
                        {commonStr.cancel}
                    </Button>
                    <Button color="pink" onClick={handleSave} loading={loading}>
                        {commonStr.save}
                    </Button>
                </div>
            </div>

            {error && (
                <Alert variant="light" color="red" icon={<IconAlertCircle />} className="shadow-sm">
                    {error}
                </Alert>
            )}

            <div className="space-y-4">
                <Grid>
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                        <TextInput
                            label={dashStr.books.titleLabel}
                            placeholder={dashStr.books.titlePlaceholder}
                            value={formData.title || ""}
                            onChange={(e) => handleChange("title", e.currentTarget.value)}
                            required
                        />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                        <TextInput
                            label={dashStr.books.authorLabel}
                            placeholder={dashStr.books.authorPlaceholder}
                            value={formData.author || ""}
                            onChange={(e) => handleChange("author", e.currentTarget.value)}
                            required
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 4 }}>
                        <Autocomplete
                            label={dashStr.books.statusLabel}
                            placeholder={dashStr.books.statusPlaceholder}
                            data={[...dashStr.books.statusPresets]}
                            // 欄位是空的、或內容剛好是某個選項時列出全部；其他內容照常自訂輸入
                            filter={({ options, search }) => {
                                const term = search.trim().toLowerCase();
                                const exact = options.some((option) => "label" in option && option.label.toLowerCase() === term);
                                if (!term || exact) return options;
                                return options.filter((option) => "label" in option && option.label.toLowerCase().includes(term));
                            }}
                            value={formData.status || ""}
                            onChange={(value) => handleChange("status", value)}
                        />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 4 }}>
                        <TagsInput
                            label={dashStr.books.typeLabel}
                            placeholder={dashStr.books.typeOptions.novel} // Or a general placeholder
                            data={availableTypes}
                            value={(formData.types as string[]) || []}
                            onChange={(val) => handleChange("types", val)}
                            clearable
                        />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 4 }}>
                        <TextInput
                            label={dashStr.books.editionLabel}
                            placeholder={dashStr.books.editionPlaceholder}
                            value={formData.edition || ""}
                            onChange={(e) => handleChange("edition", e.currentTarget.value)}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 6 }}>
                        <Autocomplete
                            label={dashStr.books.publisherLabel}
                            placeholder={dashStr.books.publisherPlaceholder}
                            data={publishers.map((p) => p.name)}
                            limit={50}
                            maxDropdownHeight={280}
                            // 清單依書籍數量由多到少排列；不分大小寫比對。欄位是空的、或內容剛好是某個出版社時，列出全部讓人直接挑
                            filter={({ options, search }) => {
                                const term = search.trim().toLowerCase();
                                const exact = options.some((option) => "label" in option && option.label.toLowerCase() === term);
                                if (!term || exact) return options;
                                return options.filter((option) => "label" in option && option.label.toLowerCase().includes(term));
                            }}
                            renderOption={({ option }) => (
                                <div className="flex w-full items-center justify-between gap-3">
                                    <span className="min-w-0 break-words">{option.value}</span>
                                    <span className="shrink-0 text-xs text-brand-soft">{dashStr.books.publisherBookCount(publisherCounts.get(option.value) ?? 0)}</span>
                                </div>
                            )}
                            value={formData.publisher || ""}
                            onChange={(value) => handleChange("publisher", value)}
                        />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                        <TextInput
                            label={dashStr.books.publishDateLabel}
                            placeholder={dashStr.books.publishDatePlaceholder}
                            value={formData.publish_date || ""}
                            onChange={(e) => handleChange("publish_date", e.currentTarget.value)}
                            type="date"
                        />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 12 }}>
                        <TextInput
                            label={dashStr.books.isbnLabel}
                            placeholder={dashStr.books.isbnPlaceholder}
                            value={formData.isbn || ""}
                            onChange={(e) => handleChange("isbn", e.currentTarget.value)}
                        />
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, sm: 4 }}>
                        <TextInput
                            label={dashStr.books.bindingLabel}
                            placeholder={dashStr.books.bindingPlaceholder}
                            value={formData.binding || ""}
                            onChange={(e) => handleChange("binding", e.currentTarget.value)}
                        />
                    </Grid.Col>

                    <Grid.Col span={12}>
                        <div className="flex items-end gap-2">
                            <TextInput
                                className="flex-1"
                                label={dashStr.books.imageUrlLabel}
                                placeholder={dashStr.books.imageUrlPlaceholder}
                                value={formData.image_url || ""}
                                onChange={(e) => handleChange("image_url", e.currentTarget.value)}
                            />
                            <FileButton onChange={handleCoverUpload} accept={IMAGE_ACCEPT} disabled={uploadingCover}>
                                {(props) => (
                                    <Button {...props} variant="default" leftSection={<IconUpload size={16} />} loading={uploadingCover}>
                                        {uploadingCover ? dashStr.books.uploadingCover : dashStr.books.uploadCover}
                                    </Button>
                                )}
                            </FileButton>
                        </div>
                        <p className="mt-1 text-xs text-brand-soft">{dashStr.books.coverUploadHint}</p>
                        {formData.image_url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={formData.image_url} alt="" className="mt-2 h-32 w-auto rounded-md border border-brand-border object-cover" />
                        )}
                    </Grid.Col>
                    <Grid.Col span={12}>
                        <TextInput
                            label={dashStr.books.altTitlesLabel}
                            placeholder={dashStr.books.altTitlesPlaceholder}
                            value={(formData.alt_titles || []).join(", ")}
                            onChange={(e) => {
                                const val = e.currentTarget.value;
                                handleChange("alt_titles", val ? val.split(",").map(s => s.trim()).filter(Boolean) : []);
                            }}
                        />
                    </Grid.Col>
                    <Grid.Col span={12}>
                        <div className="border border-pink-100 p-4 rounded-xl space-y-3 bg-pink-50/50">
                            <div className="text-sm font-semibold text-[#2d1c26]">{dashStr.books.seriesInfo}</div>
                            <Grid>
                                <Grid.Col span={{ base: 12, sm: 6 }}>
                                    <Autocomplete
                                        label={dashStr.books.seriesName}
                                        // description={dashStr.books.seriesNameSuggest}
                                        placeholder={dashStr.books.seriesNamePlaceholder}
                                        data={seriesNames}
                                        limit={20}
                                        // 不分大小寫比對，避免 abc / ABC 被當成不同系列
                                        filter={({ options, search }) => {
                                            const term = search.trim().toLowerCase();
                                            return options.filter((option) => "label" in option && option.label.toLowerCase().includes(term));
                                        }}
                                        value={formData.series_name || ""}
                                        onChange={(value) => handleChange("series_name", value)}
                                    />
                                </Grid.Col>
                                <Grid.Col span={{ base: 12, sm: 6 }}>
                                    <TextInput
                                        label={dashStr.books.seriesOrder}
                                        placeholder={dashStr.books.seriesOrderPlaceholder}
                                        value={formData.series_comment || ""}
                                        onChange={(e) => handleChange("series_comment", e.currentTarget.value)}
                                    />
                                </Grid.Col>
                            </Grid>
                        </div>
                    </Grid.Col>

                    <Grid.Col span={12}>
                        <Textarea
                            label={dashStr.books.descriptionLabel}
                            placeholder={dashStr.books.descriptionPlaceholder}
                            value={formData.description || ""}
                            onChange={(e) => handleChange("description", e.currentTarget.value)}
                            minRows={4}
                            autosize
                        />
                    </Grid.Col>
                    <Grid.Col span={12}>
                        <Textarea
                            label={dashStr.books.commentLabel}
                            placeholder={dashStr.books.commentPlaceholder}
                            value={formData.comment || ""}
                            onChange={(e) => handleChange("comment", e.currentTarget.value)}
                            minRows={4}
                            autosize
                        />
                    </Grid.Col>
                </Grid>
            </div>

            {/* <div className="flex justify-end gap-2 pt-4 border-t border-pink-50">
                <Button variant="default" onClick={() => router.push(redirectAfterSave)} disabled={loading}>
                    {commonStr.cancel}
                </Button>
                <Button color="pink" onClick={handleSave} loading={loading}>
                    {commonStr.save}
                </Button>
            </div> */}
        </div>
    );
}
