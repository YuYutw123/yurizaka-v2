"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";

type CommentItem = {
    id: string;
    content: string;
    createdAt: string;
    userId?: string;
    displayName: string;
};

type CommentsProps = {
    articleId: string;
};

function formatDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString("zh-TW", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function Comments({ articleId }: CommentsProps) {
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [content, setContent] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [loggedIn, setLoggedIn] = useState(false);
    const [currentUser, setCurrentUser] = useState<{ id: string; username?: string } | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        fetch("/api/auth/me")
            .then((res) => {
                if (!res.ok) return null;
                return res.json();
            })
            .then((payload) => {
                if (!mounted) return;
                setLoggedIn(Boolean(payload?.user));
                setCurrentUser(payload?.user ?? null);
            })
            .catch(() => {
                if (!mounted) return;
                setLoggedIn(false);
                setCurrentUser(null);
            });

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        setError(null);
        fetch(`/api/comments?articleId=${encodeURIComponent(articleId)}`)
            .then((res) => res.json())
            .then((data) => {
                if (!mounted) return;
                setComments(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (!mounted) return;
                setError("留言載入失敗");
            })
            .finally(() => {
                if (!mounted) return;
                setLoading(false);
            });

        return () => {
            mounted = false;
        };
    }, [articleId]);

    // Close the options menu when clicking anywhere else
    useEffect(() => {
        if (!openMenuId) return;
        const handleOutsideClick = () => {
            setOpenMenuId(null);
        };
        window.addEventListener("click", handleOutsideClick);
        return () => window.removeEventListener("click", handleOutsideClick);
    }, [openMenuId]);

    const existingComment = currentUser ? comments.find((c) => c.userId === currentUser.id) : null;

    // Sort comments list so that the logged-in user's comment is at index 0,
    // and the rest are kept in their original order.
    const sortedComments = [...comments].sort((a, b) => {
        if (currentUser && a.userId === currentUser.id) return -1;
        if (currentUser && b.userId === currentUser.id) return 1;
        return 0;
    });

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!content.trim()) return;

        setSubmitting(true);
        setError(null);

        try {
            const res = await fetch("/api/comments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ articleId, content: content.trim() }),
            });
            if (!res.ok) {
                const payload = await res.json().catch(() => null);
                throw new Error(payload?.message || "送出留言失敗");
            }
            const payload = await res.json();
            const next = payload?.comment as CommentItem | undefined;
            if (next) {
                setComments((prev) => [next, ...prev]);
                setContent("");
            } else {
                const refresh = await fetch(`/api/comments?articleId=${encodeURIComponent(articleId)}`);
                const list = await refresh.json();
                setComments(Array.isArray(list) ? list : []);
                setContent("");
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : "送出留言失敗";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    }

    async function handleUpdate(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!content.trim() || !existingComment) return;

        setSubmitting(true);
        setError(null);

        try {
            const res = await fetch("/api/comments", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ commentId: existingComment.id, content: content.trim() }),
            });
            if (!res.ok) {
                const payload = await res.json().catch(() => null);
                throw new Error(payload?.message || "更新留言失敗");
            }
            const payload = await res.json();
            const updated = payload?.comment as CommentItem | undefined;
            if (updated) {
                setComments((prev) =>
                    prev.map((c) => (c.id === updated.id ? { ...c, content: updated.content } : c))
                );
                setContent("");
                setIsEditing(false);
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : "更新留言失敗";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDelete() {
        if (!existingComment) return;
        if (!confirm("確定要刪除您的留言嗎？")) return;

        setSubmitting(true);
        setError(null);

        try {
            const res = await fetch(`/api/comments?commentId=${encodeURIComponent(existingComment.id)}`, {
                method: "DELETE",
            });
            if (!res.ok) {
                const payload = await res.json().catch(() => null);
                throw new Error(payload?.message || "刪除留言失敗");
            }
            setComments((prev) => prev.filter((c) => c.id !== existingComment.id));
            setContent("");
            setIsEditing(false);
        } catch (err) {
            const message = err instanceof Error ? err.message : "刪除留言失敗";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mt-10 bg-white mb-12">
            <h3 className="text-lg font-semibold text-[#1e1220]">留言</h3>
            {loggedIn ? (
                (!existingComment || isEditing) && (
                    <div id="comment-form" className="scroll-mt-20">
                        <form onSubmit={isEditing ? handleUpdate : handleSubmit} className="mt-4">
                            <div className="relative rounded-xl border border-[#f3d5e4] bg-white p-5 shadow-sm transition hover:shadow-md focus-within:border-pink-300 focus-within:ring-1 focus-within:ring-pink-300/30">
                                {isEditing && (
                                    <div className="text-xs font-semibold text-[#8c7382] mb-2">編輯您的留言</div>
                                )}
                                <textarea
                                    id="comment-input-area"
                                    value={content}
                                    onChange={(event) => setContent(event.target.value)}
                                    placeholder="分享你的想法..."
                                    rows={3}
                                    className="w-full resize-none border-0 p-0 text-sm focus:outline-none focus:ring-0 text-[#1e1220] placeholder-[#b86a94]/50"
                                    style={{ fontSize: "14px" }}
                                />
                                <div className="flex items-center justify-between border-t border-pink-50 pt-3 mt-2">
                                    <div className="text-xs text-red-500">
                                        {error}
                                    </div>
                                    <div className="flex gap-2">
                                        {isEditing && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsEditing(false);
                                                    setContent("");
                                                    setError(null);
                                                }}
                                                className="rounded-full border border-[#f3d5e4] bg-white px-4 py-1 text-xs font-semibold text-[#6b5462] hover:bg-pink-50 transition cursor-pointer"
                                                style={{ fontSize: "12px" }}
                                            >
                                                取消
                                            </button>
                                        )}
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="rounded-full bg-pink-500 px-4 py-1 text-xs font-semibold text-white shadow-sm hover:bg-pink-600 transition disabled:opacity-50 cursor-pointer"
                                            style={{ fontSize: "12px" }}
                                        >
                                            {submitting ? "處理中..." : isEditing ? "更新" : "送出留言"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                )
            ) : (
                <p className="mt-3 text-sm text-[#6b5462]">
                    需要登入才能留言。<Link href="/login" className="text-pink-600">前往登入</Link>
                </p>
            )}

            <div className="mt-6 space-y-4">
                {loading ? (
                    <p className="text-sm text-[#6b5462]">載入中...</p>
                ) : comments.length === 0 ? (
                    <p className="text-sm text-[#6b5462]">目前沒有留言。</p>
                ) : (
                    sortedComments.map((item) => {
                        const isCurrentUser = currentUser && item.userId === currentUser.id;
                        return (
                            <div
                                key={item.id}
                                className={`relative rounded-xl border p-5 shadow-sm transition hover:shadow-md overflow-visible ${isCurrentUser
                                    ? "bg-[#fff5f9] border-pink-300 ring-1 ring-pink-300/30"
                                    : "border-[#f3d5e4] bg-white"
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-4 mb-3">
                                    <div className="flex items-center gap-2">
                                        {/* Avatar */}
                                        <div className="h-8 w-8 rounded-full bg-pink-100 flex items-center justify-center text-xs font-bold text-pink-600 uppercase shrink-0">
                                            {item.displayName.slice(0, 2)}
                                        </div>
                                        <div>
                                            <span className="font-semibold text-sm text-[#1e1220]">
                                                {item.displayName}
                                            </span>
                                            {isCurrentUser && (
                                                <span className="ml-2 rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-semibold text-pink-600 border border-pink-100">
                                                    我的留言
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
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOpenMenuId(openMenuId === item.id ? null : item.id);
                                                    }}
                                                    className="text-pink-400 hover:text-pink-600 transition p-1 rounded-lg hover:bg-pink-50 cursor-pointer border-0 bg-transparent"
                                                    aria-label="更多選項"
                                                >
                                                    <MoreHorizIcon fontSize="small" />
                                                </button>
                                                {openMenuId === item.id && (
                                                    <div className="absolute right-0 mt-1 w-32 rounded-md px-1 border border-pink-200 bg-white py-1 shadow-lg z-20 text-xs text-gray-800">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setIsEditing(true);
                                                                setContent(item.content);
                                                                setOpenMenuId(null);
                                                                setTimeout(() => {
                                                                    const formEl = document.getElementById("comment-form");
                                                                    if (formEl) {
                                                                        formEl.scrollIntoView({ behavior: "smooth" });
                                                                        const textarea = document.getElementById("comment-input-area") as HTMLTextAreaElement | null;
                                                                        if (textarea) textarea.focus();
                                                                    }
                                                                }, 50);
                                                            }}
                                                            className="flex w-full items-center px-3 py-2 text-left text-pink-700 hover:bg-pink-50 font-medium cursor-pointer border-0 bg-transparent"
                                                        >
                                                            編輯留言
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenMenuId(null);
                                                                handleDelete();
                                                            }}
                                                            className="flex w-full items-center px-3 py-2 text-left text-rose-600 hover:bg-rose-50 font-medium cursor-pointer border-0 bg-transparent"
                                                        >
                                                            刪除留言
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <p className="text-sm text-[#1e1220] whitespace-pre-wrap leading-relaxed">
                                    {item.content}
                                </p>
                            </div>
                        );
                    })
                )}
            </div>
        </section>
    );
}
