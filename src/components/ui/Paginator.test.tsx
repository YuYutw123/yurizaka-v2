// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import Paginator, { paginationWidth, pickPaginationLayout, type PaginatorProps } from "./Paginator";
import { common as commonStr } from "@/lib/strings";

const str = commonStr.pagination;

function setup(props: Partial<PaginatorProps> = {}) {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const utils = render(
        <MantineProvider>
            <Paginator page={1} total={235} pageSize={20} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} {...props} />
        </MantineProvider>,
    );
    return { ...utils, onPageChange, onPageSizeChange };
}

describe("Paginator", () => {
    it("顯示目前範圍與總筆數", () => {
        setup({ page: 2 });
        expect(screen.getByText(str.range(21, 40, 235))).toBeInTheDocument();
    });

    it("最後一頁的範圍不超過總筆數", () => {
        setup({ page: 12 });
        expect(screen.getByText(str.range(221, 235, 235))).toBeInTheDocument();
    });

    it("沒有資料時不顯示", () => {
        const { container } = setup({ total: 0 });
        expect(container.querySelector("nav")).toBeNull();
    });

    it("只有一頁時只顯示筆數，不顯示頁碼", () => {
        setup({ total: 8, pageSize: 20, onPageSizeChange: undefined });
        expect(screen.getByText(str.range(1, 8, 8))).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "2" })).toBeNull();
    });

    it("沒有「跳至指定頁」輸入框", () => {
        setup();
        expect(screen.queryByRole("spinbutton")).toBeNull();
    });

    it("頁碼超過總頁數（例如網址被改成 ?page=999）時自動回到最後一頁", () => {
        const { onPageChange } = setup({ page: 999 });
        expect(onPageChange).toHaveBeenCalledWith(12);
    });

    it("載入中時不自動修正頁碼（避免總筆數尚未更新時誤判）", () => {
        const { onPageChange } = setup({ page: 999, disabled: true });
        expect(onPageChange).not.toHaveBeenCalled();
    });

    it("切換每頁筆數", () => {
        const { onPageSizeChange } = setup();
        fireEvent.change(screen.getByRole("combobox", { name: `${str.perPage} N ${str.perPageSuffix}` }), { target: { value: "50" } });
        expect(onPageSizeChange).toHaveBeenCalledWith(50);
    });

    it("沒有提供 onPageSizeChange 時不顯示每頁筆數選單", () => {
        setup({ onPageSizeChange: undefined });
        expect(screen.queryByText(str.perPage)).toBeNull();
    });
});

describe("pickPaginationLayout（寬度不夠時縮減頁碼）", () => {
    // 瀏覽器實測：「第 1–4 筆，共 23 筆」121px、「每頁 [4] 筆」112px（分隔線另計 13px）
    // 同一列可用寬度 ＝ 容器 − 121 − 16；每頁筆數佔 112 ＋ 13 ＋ 16 ＝ 141
    const base = { rangeWidth: 121, sizeWidth: 112, totalPages: 42 };

    it("頁碼寬度：7 個項目＋上下頁 ＝ 9×32 ＋ 8×6；頁數少時全部顯示", () => {
        expect(paginationWidth(42, 1, true)).toBe(9 * 32 + 8 * 6);
        expect(paginationWidth(3, 1, true)).toBe(5 * 32 + 4 * 6);
    });

    it("寬度足夠（作品列表 945px）：顯示前後頁與上下頁箭頭", () => {
        expect(pickPaginationLayout({ ...base, containerWidth: 945 })).toEqual({ siblings: 1, withControls: true, stacked: false });
    });

    it("較窄（首頁卡片 543px）：只留第一頁 / 目前頁 / 最後頁（260 ＋ 141 ≤ 406）", () => {
        expect(pickPaginationLayout({ ...base, containerWidth: 543 })).toEqual({ siblings: 0, withControls: true, stacked: false });
        expect(pickPaginationLayout({ ...base, totalPages: 6, containerWidth: 543 })).toEqual({ siblings: 0, withControls: true, stacked: false });
    });

    it("更窄：再拿掉上下頁箭頭（184 ＋ 141 ≤ 363）", () => {
        expect(pickPaginationLayout({ ...base, containerWidth: 500 })).toEqual({ siblings: 0, withControls: false, stacked: false });
    });

    it("同一列放不下時右側換到下一行，改用整個寬度重新挑選，保留上下頁箭頭", () => {
        // 同一列可用 440−137＝303，最精簡也放不下；換行後可用 440：260 ＋ 141 ＝ 401 ≤ 440
        expect(pickPaginationLayout({ ...base, containerWidth: 440 })).toEqual({ siblings: 0, withControls: true, stacked: false });
    });

    it("手機：換行後也放不下時，頁碼獨立一行並保留上下頁箭頭", () => {
        // 343px：頁碼獨佔一行，完整的 336 ≤ 343
        expect(pickPaginationLayout({ ...base, containerWidth: 343 })).toEqual({ siblings: 1, withControls: true, stacked: true });
        // 300px：只留第一頁 / 目前頁 / 最後頁（260 ≤ 300），箭頭仍在
        expect(pickPaginationLayout({ ...base, containerWidth: 300 })).toEqual({ siblings: 0, withControls: true, stacked: true });
    });

    it("極窄（連 260px 都沒有）才拿掉上下頁箭頭", () => {
        expect(pickPaginationLayout({ ...base, containerWidth: 240 })).toEqual({ siblings: 0, withControls: false, stacked: true });
    });

    it("尚未量到寬度時使用最完整的顯示方式", () => {
        expect(pickPaginationLayout({ ...base, containerWidth: 0 })).toEqual({ siblings: 1, withControls: true, stacked: false });
    });
});
