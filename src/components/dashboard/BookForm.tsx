"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, TextInput, Textarea, Select, Grid, Loader, Alert, TagsInput } from "@mantine/core";
import type { BookRecord } from "@/types/book";
import { dashboard as dashStr, common as commonStr } from "@/lib/strings";

interface BookFormProps {
    book?: BookRecord | null;
    redirectAfterSave?: string;
}

export default function BookForm({ book, redirectAfterSave = "/dashboard/books" }: BookFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [fetchingIsbn, setFetchingIsbn] = useState(false);
    const [error, setError] = useState("");
    const [fetchMessage, setFetchMessage] = useState({ type: "", text: "" });
    const [availableTypes, setAvailableTypes] = useState<string[]>([]);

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
        status: "draft",
        types: [],
        image_url: "",
        description: "",
        alt_titles: [],
        series_name: "",
        series_order: "",
        book_relations: [],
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
                status: book.status || "draft",
                types: book.types 
                    ? (Array.isArray(book.types) 
                        ? book.types.map(t => typeof t === "string" ? t : t.name) 
                        : []) 
                    : [],
                image_url: book.image_url || "",
                description: book.description || "",
                alt_titles: book.alt_titles || [],
                series_name: book.series_name || "",
                series_order: book.series_order || "",
                book_relations: book.book_relations?.map(r => ({
                    target_isbn: r.target_book?.isbn || r.target_isbn || "",
                    relation_type: r.relation_type || "similar"
                })) || [],
            });
        }
    }, [book]);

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

    const handleChange = (field: keyof BookRecord, value: any) => {
        setFormData((prev: Partial<BookRecord>) => ({ ...prev, [field]: value }));
    };

    const handleFetchIsbn = async () => {
        if (!formData.isbn) return;

        setFetchingIsbn(true);
        setFetchMessage({ type: "", text: "" });

        try {
            const gasUrl = process.env.NEXT_PUBLIC_GAS_ISBN_URL;
            if (!gasUrl) {
                throw new Error("NEXT_PUBLIC_GAS_ISBN_URL is not configured.");
            }

            const res = await fetch(`${gasUrl}?isbn=${encodeURIComponent(formData.isbn)}`);
            const json = await res.json();

            if (!res.ok || json.error) {
                throw new Error(json.error || dashStr.books.fetchIsbnFailed);
            }

            const data = json.data;
            if (data) {
                setFormData((prev: Partial<BookRecord>) => ({
                    ...prev,
                    title: data.title || prev.title,
                    author: data.author || prev.author,
                    publisher: data.publisher || prev.publisher,
                    publish_date: data.publishDate ? data.publishDate.replace(/\//g, '-') : prev.publish_date,
                    publish_place: data.publishPlace || prev.publish_place,
                    edition: data.edition || prev.edition,
                    language: data.language || prev.language,
                    binding: data.binding || prev.binding,
                    rating: data.rating || prev.rating,
                    image_url: data.imageUrl || prev.image_url,
                    description: data.description || prev.description,
                }));
                setFetchMessage({ type: "success", text: dashStr.books.fetchIsbnSuccess });
            }
        } catch (err: any) {
            console.error("Fetch ISBN error:", err);
            setFetchMessage({ type: "error", text: err.message || dashStr.books.fetchIsbnFailed });
        } finally {
            setFetchingIsbn(false);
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
                throw new Error(err.error || "Save failed");
            }

            router.push(redirectAfterSave);
            router.refresh();
        } catch (err: any) {
            setError(err.message || "An error occurred while saving.");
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
                    <Button variant="default" onClick={() => router.push(redirectAfterSave)} disabled={loading}>
                        {commonStr.cancel}
                    </Button>
                    <Button color="pink" onClick={handleSave} loading={loading}>
                        {commonStr.save}
                    </Button>
                </div>
            </div>

            {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                    {error}
                </div>
            )}

            <div className="space-y-4">
                {/* ISBN Fetching Section */}
                <div className="p-4 bg-pink-50/50 rounded-lg border border-pink-100">
                    <div className="flex items-end gap-2">
                        <TextInput
                            label={dashStr.books.isbnLabel}
                            placeholder={dashStr.books.isbnPlaceholder}
                            value={formData.isbn || ""}
                            onChange={(e) => handleChange("isbn", e.currentTarget.value)}
                            className="flex-1"
                        />
                        <Button
                            variant="light"
                            color="pink"
                            onClick={handleFetchIsbn}
                            loading={fetchingIsbn}
                            disabled={!formData.isbn}
                        >
                            {dashStr.books.fetchIsbn}
                        </Button>
                    </div>
                    {fetchMessage.text && (
                        <p className={`mt-2 text-sm ${fetchMessage.type === "error" ? "text-red-500" : "text-green-600"}`}>
                            {fetchMessage.text}
                        </p>
                    )}
                </div>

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
                        <Select
                            label={dashStr.books.statusLabel}
                            value={formData.status || "draft"}
                            onChange={(v) => handleChange("status", v)}
                            data={[
                                { value: "published", label: dashStr.books.statusOptions.published },
                                { value: "upcoming", label: dashStr.books.statusOptions.upcoming },
                                { value: "draft", label: dashStr.books.statusOptions.draft },
                            ]}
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
                        <TextInput
                            label={dashStr.books.publisherLabel}
                            placeholder={dashStr.books.publisherPlaceholder}
                            value={formData.publisher || ""}
                            onChange={(e) => handleChange("publisher", e.currentTarget.value)}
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

                    <Grid.Col span={{ base: 12, sm: 4 }}>
                        <TextInput
                            label={dashStr.books.languageLabel}
                            placeholder={dashStr.books.languagePlaceholder}
                            value={formData.language || ""}
                            onChange={(e) => handleChange("language", e.currentTarget.value)}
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
                    <Grid.Col span={{ base: 12, sm: 4 }}>
                        <TextInput
                            label={dashStr.books.publishPlaceLabel}
                            placeholder={dashStr.books.publishPlacePlaceholder}
                            value={formData.publish_place || ""}
                            onChange={(e) => handleChange("publish_place", e.currentTarget.value)}
                        />
                    </Grid.Col>

                    <Grid.Col span={12}>
                        <TextInput
                            label={dashStr.books.imageUrlLabel}
                            placeholder={dashStr.books.imageUrlPlaceholder}
                            value={formData.image_url || ""}
                            onChange={(e) => handleChange("image_url", e.currentTarget.value)}
                        />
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
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                        <TextInput
                            label={dashStr.books.seriesName}
                            placeholder={dashStr.books.seriesNamePlaceholder}
                            value={formData.series_name || ""}
                            onChange={(e) => handleChange("series_name", e.currentTarget.value)}
                        />
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 6 }}>
                        <TextInput
                            label={dashStr.books.seriesOrder}
                            placeholder={dashStr.books.seriesOrderPlaceholder}
                            value={formData.series_order || ""}
                            onChange={(e) => handleChange("series_order", e.currentTarget.value)}
                        />
                    </Grid.Col>
                    <Grid.Col span={12}>
                        <div className="border border-pink-100 p-4 rounded-xl space-y-3 bg-pink-50/30">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-medium text-[#2d1c26]">{dashStr.books.bookRelations}</label>
                                <Button 
                                    variant="light" size="xs" color="pink" 
                                    onClick={() => handleChange("book_relations", [...(formData.book_relations || []), { target_isbn: "", relation_type: "similar" }])}
                                >
                                    + {dashStr.books.addRelation}
                                </Button>
                            </div>
                            {(formData.book_relations || []).map((rel, index) => (
                                <div key={index} className="flex gap-2 items-end">
                                    <TextInput
                                        className="flex-1"
                                        label={dashStr.books.targetIsbn}
                                        value={rel.target_isbn || ""}
                                        onChange={(e) => {
                                            const newRels = [...(formData.book_relations || [])];
                                            newRels[index].target_isbn = e.currentTarget.value;
                                            handleChange("book_relations", newRels);
                                        }}
                                    />
                                    <Select
                                        className="w-32"
                                        label={dashStr.books.relationType}
                                        value={rel.relation_type}
                                        onChange={(val) => {
                                            const newRels = [...(formData.book_relations || [])];
                                            newRels[index].relation_type = val || "similar";
                                            handleChange("book_relations", newRels);
                                        }}
                                        data={[
                                            { value: "prequel", label: dashStr.books.relationOptions.prequel },
                                            { value: "sequel", label: dashStr.books.relationOptions.sequel },
                                            { value: "spinoff", label: dashStr.books.relationOptions.spinoff },
                                            { value: "similar", label: dashStr.books.relationOptions.similar },
                                            { value: "other", label: dashStr.books.relationOptions.other },
                                        ]}
                                    />
                                    <Button color="red" variant="subtle" onClick={() => {
                                        const newRels = [...(formData.book_relations || [])];
                                        newRels.splice(index, 1);
                                        handleChange("book_relations", newRels);
                                    }}>
                                        X
                                    </Button>
                                </div>
                            ))}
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
