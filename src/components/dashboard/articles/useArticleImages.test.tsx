// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useArticleImages } from "./useArticleImages";
import type { StorageFile } from "@/types/storage-image";

const ARTICLE_ID = "0b1e7a5e-1c2d-4e5f-9a8b-123456789abc";
const url = (path: string) => `https://img.yurizaka.com/storage/v1/object/public/article_images/${path}`;
const storageFile = (path: string, size = 100): StorageFile => ({
    path,
    name: path.split("/").pop()!,
    size,
    mimeType: "image/png",
    createdAt: "2026-10-14T00:00:00Z",
    url: url(path),
});

const IN_CONTENT = `articles/${ARTICLE_ID}/in-content.png`;
const UNUSED = `articles/${ARTICLE_ID}/unused.png`;
const THUMB = `articles/${ARTICLE_ID}/thumb.png`;
const LEGACY = "posts/2026/09/legacy.png";
const EXTERNAL = "https://example.com/cover.jpg";

function stubApi(files: StorageFile[]) {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "DELETE") return new Response(JSON.stringify({ deleted: [] }), { status: 200 });
        return new Response(JSON.stringify({ images: files }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

describe("useArticleImages", () => {
    it("合併內文、縮圖與文章資料夾的圖片並標示狀態", async () => {
        stubApi([storageFile(IN_CONTENT, 1000), storageFile(UNUSED, 2000), storageFile(THUMB, 3000)]);
        const markdown = `![a](${url(IN_CONTENT)})\n![b](${url(LEGACY)})\n![c](${EXTERNAL})`;

        const { result } = renderHook(() => useArticleImages(ARTICLE_ID, markdown, url(THUMB)));
        await waitFor(() => expect(result.current.loading).toBe(false));

        const byKey = Object.fromEntries(result.current.items.map((i) => [i.key, i]));
        expect(byKey[IN_CONTENT]).toMatchObject({ inContent: true, isThumbnail: false, inFolder: true, size: 1000 });
        expect(byKey[THUMB]).toMatchObject({ inContent: false, isThumbnail: true, inFolder: true, size: 3000 });
        expect(byKey[UNUSED]).toMatchObject({ inContent: false, isThumbnail: false, inFolder: true, size: 2000 });
        expect(byKey[LEGACY]).toMatchObject({ inContent: true, inFolder: false, path: LEGACY, size: null });
        expect(byKey[EXTERNAL]).toMatchObject({ inContent: true, path: null, name: "cover.jpg" });

        // 使用中的排在未使用的前面
        expect(result.current.items.at(-1)?.key).toBe(UNUSED);
    });

    it("內文變更時即時更新（不需重新呼叫 API）", async () => {
        const fetchMock = stubApi([storageFile(UNUSED)]);
        const { result, rerender } = renderHook(({ md }) => useArticleImages(ARTICLE_ID, md, ""), { initialProps: { md: "" } });
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.items[0]).toMatchObject({ key: UNUSED, inContent: false });

        rerender({ md: `![x](${url(UNUSED)})` });
        expect(result.current.items[0]).toMatchObject({ key: UNUSED, inContent: true });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("刪除檔案時呼叫 DELETE 並從清單移除", async () => {
        const fetchMock = stubApi([storageFile(UNUSED)]);
        const { result } = renderHook(() => useArticleImages(ARTICLE_ID, "", ""));
        await waitFor(() => expect(result.current.items).toHaveLength(1));

        await act(() => result.current.removeFile(UNUSED));

        expect(fetchMock).toHaveBeenLastCalledWith(
            `/api/articles/${ARTICLE_ID}/images`,
            expect.objectContaining({ method: "DELETE", body: JSON.stringify({ path: UNUSED }) }),
        );
        expect(result.current.items).toHaveLength(0);
    });

    it("讀取資料夾失敗時 error 為 true，內文圖片仍會顯示", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 403 })));
        const { result } = renderHook(() => useArticleImages(ARTICLE_ID, `![x](${EXTERNAL})`, ""));
        await waitFor(() => expect(result.current.error).toBe(true));
        expect(result.current.items.map((i) => i.key)).toEqual([EXTERNAL]);
    });
});
