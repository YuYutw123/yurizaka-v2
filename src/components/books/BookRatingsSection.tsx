/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import { books as bookStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";

interface RatingItem {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    userId: string;
    displayName: string;
}

interface BookRatingsSectionProps {
    bookId: string;
}

export default function BookRatingsSection({ bookId }: BookRatingsSectionProps) {
    const router = useRouter();
    const [ratings, setRatings] = useState<RatingItem[]>([]);
    const [user, setUser] = useState<{ id: string; username: string } | null>(null);
    const [ratingInput, setRatingInput] = useState(1);
    const [commentInput, setCommentInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [sortBy, setSortBy] = useState<"newest" | "oldest" | "recommended">("newest");

    const fetchRatings = async () => {
        try {
            const res = await fetch(`/api/books/ratings?bookId=${bookId}`);
            if (res.ok) {
                const data = await res.json();
                setRatings(data);
            }
        } catch (err) {
            console.error("Failed to load ratings", err);
        }
    };

    useEffect(() => {
        let mounted = true;

        const init = async () => {
            await Promise.all([
                // Fetch logged in user
                fetch("/api/auth/me")
                    .then((res) => (res.ok ? res.json() : null))
                    .then((data) => {
                        if (mounted && data?.user) {
                            setUser(data.user);
                        }
                    })
                    .catch(() => { }),
                // Fetch book ratings
                fetchRatings()
            ]);
            if (mounted) setLoading(false);
        };

        init();

        return () => {
            mounted = false;
        };
    }, [bookId]);

    // Check if user has already reviewed
    const existingReview = user ? ratings.find((r) => r.userId === user.id) : null;

    // Prefill form if there's an existing review
    useEffect(() => {
        if (existingReview) {
            setRatingInput(existingReview.rating);
            setCommentInput(existingReview.comment || "");
        } else {
            setRatingInput(1);
            setCommentInput("");
        }
    }, [existingReview]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");

        try {
            const res = await fetch("/api/books/ratings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    bookId,
                    rating: ratingInput,
                    comment: commentInput.trim(),
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || data.error || bookStr.ratings.saveFailed);
            }

            setSuccessMsg(existingReview ? bookStr.ratings.saveSuccess : bookStr.ratings.submitSuccess);
            setIsEditing(false);
            await fetchRatings();
            router.refresh();
        } catch (err: unknown) {
            setErrorMsg((err instanceof Error ? err.message : String(err)) || bookStr.ratings.unknownError);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm(bookStr.ratings.deleteConfirm)) return;
        setSaving(true);
        setErrorMsg("");
        setSuccessMsg("");
        try {
            const res = await fetch(`/api/books/ratings?bookId=${bookId}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.message || data.error || bookStr.ratings.deleteFailed);
            }
            setSuccessMsg(bookStr.ratings.deleteSuccess);
            setRatingInput(1);
            setCommentInput("");
            setIsEditing(false);
            await fetchRatings();
            router.refresh();
        } catch (err: unknown) {
            setErrorMsg((err instanceof Error ? err.message : String(err)) || bookStr.ratings.unknownError);
        } finally {
            setSaving(false);
            setOpenMenuId(null);
        }
    };

    if (loading) {
        return (
            <div className="mt-12 flex justify-center py-8">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-pink-300 border-t-pink-600" />
            </div>
        );
    }

    // Sort ratings list so that the logged-in user's review is at index 0,
    // and the rest are sorted according to sortBy.
    const sortedRatings = [...ratings].sort((a, b) => {
        if (user && a.userId === user.id) return -1;
        if (user && b.userId === user.id) return 1;

        if (sortBy === "newest") {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === "oldest") {
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === "recommended") {
            if (a.rating !== b.rating) {
                return b.rating - a.rating;
            }
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return 0;
    });

    return (
        <section className="mt-12 space-y-8 px-2 md:px-0">
            <div className="flex items-center justify-between border-b border-[#f3d5e4] pb-3">
                <h2 className="text-xl font-bold text-[#1e1220] flex items-center gap-2">
                    <span>{bookStr.ratings.sectionTitle}</span>
                    <span className="rounded-full bg-[#fce8f2] px-2 py-0.5 text-xs text-[#d63a7a]">
                        {ratings.length} {bookStr.ratings.countSuffix}
                    </span>
                </h2>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-[#6b5462] font-medium">{bookStr.ratings.sortLabel}</span>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="rounded-lg border border-[#f3d5e4] bg-white px-2.5 py-1 text-xs text-[#1e1220] focus:border-pink-500 focus:outline-none cursor-pointer"
                    >
                        <option value="newest">{bookStr.ratings.sortOptions.newest}</option>
                        <option value="oldest">{bookStr.ratings.sortOptions.oldest}</option>
                        <option value="recommended">{bookStr.ratings.sortOptions.recommended}</option>
                    </select>
                </div>
            </div>

            <div className="space-y-6">
                {/* 留言推薦表單 (僅在未留言或編輯時顯示，並保持簡潔與大小適中) */}
                {(!existingReview || isEditing) && (
                    <div id="rating-form" className="scroll-mt-20 w-full">
                        {user ? (
                            <form onSubmit={handleSubmit} className="space-y-3">
                                <div className="relative rounded-xl border border-[#f3d5e4] bg-white p-5 shadow-sm transition hover:shadow-md focus-within:border-pink-300 focus-within:ring-1 focus-within:ring-pink-300/30">
                                    <textarea
                                        id="comment"
                                        rows={2}
                                        value={commentInput}
                                        onChange={(e) => setCommentInput(e.target.value)}
                                        placeholder={bookStr.ratings.commentPlaceholder}
                                        className="w-full resize-none border-0 p-0 text-sm focus:outline-none focus:ring-0 text-[#1e1220] placeholder-[#b86a94]/50"
                                        style={{ fontSize: "14px" }}
                                    />
                                    <div className="flex items-center justify-between border-t border-pink-50 pt-3 mt-2">
                                        <button
                                            type="button"
                                            onClick={() => setRatingInput((prev) => (prev === 1 ? 0 : 1))}
                                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer"
                                            style={{
                                                backgroundColor: ratingInput === 1 ? "#fff1f2" : "#f3f4f6",
                                                color: ratingInput === 1 ? "#e11d48" : "#4b5563",
                                                fontSize: "12px"
                                            }}
                                        >
                                            {ratingInput === 1 ? (
                                                <>
                                                    <FavoriteIcon className="text-rose-500 w-3 h-3" />
                                                    <span>{bookStr.ratings.recommend}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <FavoriteBorderIcon className="text-gray-400 w-3 h-3" />
                                                    <span>{bookStr.ratings.notRecommend}</span>
                                                </>
                                            )}
                                        </button>
                                        <div className="flex gap-2">
                                            {existingReview && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setIsEditing(false);
                                                        setRatingInput(existingReview.rating);
                                                        setCommentInput(existingReview.comment || "");
                                                        setErrorMsg("");
                                                        setSuccessMsg("");
                                                    }}
                                                    className="rounded-full border border-pale-200 bg-white px-3 py-1 text-xs font-semibold text-pale-600 hover:bg-pale-50 transition cursor-pointer"
                                                    style={{ fontSize: "12px" }}
                                                >
                                                    {bookStr.ratings.cancel}
                                                </button>
                                            )}
                                            <button
                                                type="submit"
                                                disabled={saving}
                                                className="rounded-full bg-pink-500 px-4 py-1 text-xs font-semibold text-white shadow-sm hover:bg-pink-600 transition disabled:opacity-50 cursor-pointer"
                                                style={{ fontSize: "12px" }}
                                            >
                                                {saving ? bookStr.ratings.submitting : existingReview ? bookStr.ratings.update : bookStr.ratings.submit}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {errorMsg && (
                                    <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs text-rose-800">
                                        {errorMsg}
                                    </div>
                                )}

                                {successMsg && (
                                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-800">
                                        {successMsg}
                                    </div>
                                )}
                            </form>
                        ) : (
                            <div className="rounded-xl border border-[#f3d5e4] bg-white p-5 text-center shadow-sm">
                                <p className="text-xs text-[#6b5462] mb-3">{bookStr.ratings.loginPrompt}</p>
                                <Link
                                    href="/login"
                                    className="inline-flex rounded-full bg-pink-500 px-5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-pink-600 transition"
                                    style={{ fontSize: "12px" }}
                                >
                                    {bookStr.ratings.goLogin}
                                </Link>
                            </div>
                        )}
                    </div>
                )}

                {/* 評論列表 */}
                <div className="space-y-4">
                    {sortedRatings.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#f3d5e4] p-8 text-center text-sm text-[#b86a94] bg-white/50">
                            {bookStr.ratings.noReviews}
                        </div>
                    ) : (
                        sortedRatings.map((item) => {
                            const isCurrentUser = user && item.userId === user.id;
                            return (
                                <div
                                    key={item.id}
                                    className={`relative rounded-xl border p-5 shadow-sm transition hover:shadow-md overflow-visible ${isCurrentUser
                                        ? "bg-[#fff5f9] border-pink-300 ring-1 ring-pink-300/30"
                                        : "border-[#f3d5e4] bg-white"
                                        }`}
                                >
                                    <div className="flex items-center justify-between gap-4 mb-2">
                                        <div className="flex items-center gap-2">
                                            <div className="h-8 w-8 rounded-full bg-pink-100 flex items-center justify-center text-xs font-bold text-pink-600">
                                                {item.displayName.slice(0, 2).toUpperCase()}
                                            </div>
                                            <div>
                                                <span className="font-semibold text-sm text-[#1e1220]">
                                                    {item.displayName}
                                                </span>
                                                {isCurrentUser && (
                                                    <span className="ml-2 rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-semibold text-pink-600">
                                                        {bookStr.ratings.myReview}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 relative">
                                            <span className="text-xs text-[#b86a94]">
                                                {formatDate(item.createdAt)}
                                            </span>
                                            {isCurrentUser && (
                                                <div className="relative">
                                                    <button
                                                        type="button"
                                                        onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                                                        className="text-pale-400 hover:text-pale-600 transition p-1 rounded-lg hover:bg-pale-100 cursor-pointer"
                                                        aria-label={bookStr.ratings.moreOptions}
                                                    >
                                                        <MoreHorizIcon fontSize="small" />
                                                    </button>
                                                    {openMenuId === item.id && (
                                                        <div className="absolute right-0 mt-1 w-32 rounded-md px-1 border border-pink-200 bg-white py-1 shadow-lg z-20 text-xs">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setIsEditing(true);
                                                                    setOpenMenuId(null);
                                                                    setTimeout(() => {
                                                                        const formEl = document.getElementById("rating-form");
                                                                        if (formEl) {
                                                                            formEl.scrollIntoView({ behavior: "smooth" });
                                                                            const textarea = document.getElementById("comment") as HTMLTextAreaElement | null;
                                                                            if (textarea) textarea.focus();
                                                                        }
                                                                    }, 50);
                                                                }}
                                                                className="flex w-full items-center px-3 py-2 text-left text-pale-700 hover:bg-pale-50 font-medium cursor-pointer"
                                                            >
                                                                {bookStr.ratings.editReview}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={handleDelete}
                                                                className="flex w-full items-center px-3 py-2 text-left text-rose-600 hover:bg-rose-50 font-medium cursor-pointer"
                                                            >
                                                                {bookStr.ratings.deleteReview}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {item.comment && (
                                        <p className="text-sm text-[#6b5462] whitespace-pre-wrap leading-relaxed">
                                            {item.comment}
                                        </p>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </section >
    );
}
