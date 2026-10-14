// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import BookCoverPlaceholder from "./BookCoverPlaceholder";
import RunningLoader from "./RunningLoader";
import EmptyState from "./EmptyState";
import { common as commonStr } from "@/lib/strings";

describe("BookCoverPlaceholder", () => {
    it("預設顯示「無封面」並可被輔助技術讀取", () => {
        render(<BookCoverPlaceholder />);
        expect(screen.getByRole("img", { name: commonStr.noCover })).toBeInTheDocument();
        expect(screen.getByText(commonStr.noCover)).toBeInTheDocument();
    });

    it("可自訂文字（例如空書單）並取消邊框", () => {
        render(<BookCoverPlaceholder label="空書單" bordered={false} size="lg" />);
        const el = screen.getByRole("img", { name: "空書單" });
        expect(el).not.toHaveClass("border");
        expect(el.querySelector("svg")).toHaveAttribute("width", "40");
    });
});

describe("RunningLoader", () => {
    it("依序循環顯示 跑... → 跑跑... → 跑跑跑...", () => {
        vi.useFakeTimers();
        render(<RunningLoader />);
        const [first, second, third] = commonStr.runningStages;

        expect(screen.getByRole("status")).toHaveTextContent(first);
        act(() => vi.advanceTimersByTime(400));
        expect(screen.getByRole("status")).toHaveTextContent(second);
        act(() => vi.advanceTimersByTime(400));
        expect(screen.getByRole("status")).toHaveTextContent(third);
        act(() => vi.advanceTimersByTime(400));
        expect(screen.getByRole("status")).toHaveTextContent(first);
        vi.useRealTimers();
    });
});

describe("EmptyState", () => {
    it("顯示訊息", () => {
        render(<EmptyState message="沒有資料" />);
        expect(screen.getByText("沒有資料")).toBeInTheDocument();
    });
});
