// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Button, { buttonClass } from "./Button";
import Chip, { ToggleChip } from "./Chip";
import IconButton from "./IconButton";
import { inputClass } from "./fieldStyles";

describe("Button", () => {
    it("預設為 secondary / xs（設計基準），type 為 button 不會意外送出表單", () => {
        render(<Button>回到書籍頁面</Button>);
        const btn = screen.getByRole("button", { name: "回到書籍頁面" });
        expect(btn).toHaveAttribute("type", "button");
        expect(btn).toHaveClass("rounded-xl", "border-brand-border", "bg-white", "text-xs");
    });

    it("傳入 href 時渲染為連結", () => {
        render(<Button href="/worklist" variant="primary">前往</Button>);
        const link = screen.getByRole("link", { name: "前往" });
        expect(link).toHaveAttribute("href", "/worklist");
        expect(link).toHaveClass("bg-pink-500");
    });

    it("loading 時自動 disabled 並標示忙碌，避免重複送出", () => {
        const onClick = vi.fn();
        render(
            <Button loading onClick={onClick}>
                儲存
            </Button>,
        );
        const btn = screen.getByRole("button", { name: "儲存" });
        expect(btn).toBeDisabled();
        expect(btn).toHaveAttribute("aria-busy", "true");
        fireEvent.click(btn);
        expect(onClick).not.toHaveBeenCalled();
    });

    it("buttonClass 可套用到其他元素", () => {
        expect(buttonClass("danger", "sm")).toContain("text-rose-600");
        expect(buttonClass("danger", "sm")).toContain("text-sm");
    });
});

describe("Chip / ToggleChip", () => {
    it("Chip 為膠囊形", () => {
        render(<Chip>共 3 本</Chip>);
        expect(screen.getByText("共 3 本")).toHaveClass("rounded-full", "bg-pink-50", "text-pink-700");
    });

    it("ToggleChip 以 aria-pressed 表示狀態", () => {
        const onClick = vi.fn();
        const { rerender } = render(
            <ToggleChip active={false} onClick={onClick}>
                全部
            </ToggleChip>,
        );
        const chip = screen.getByRole("button", { name: "全部" });
        expect(chip).toHaveAttribute("aria-pressed", "false");
        fireEvent.click(chip);
        expect(onClick).toHaveBeenCalledOnce();

        rerender(
            <ToggleChip active onClick={onClick}>
                全部
            </ToggleChip>,
        );
        expect(chip).toHaveAttribute("aria-pressed", "true");
        expect(chip).toHaveClass("bg-pink-500", "text-white");
    });
});

describe("IconButton", () => {
    it("必須有可讀的名稱（aria-label 與 title）", () => {
        render(
            <IconButton label="移出收藏" tone="danger">
                <svg />
            </IconButton>,
        );
        const btn = screen.getByRole("button", { name: "移出收藏" });
        expect(btn).toHaveAttribute("title", "移出收藏");
        expect(btn).toHaveClass("rounded-full");
    });

    it("loading 時 disabled", () => {
        render(
            <IconButton label="刪除" loading>
                <svg />
            </IconButton>,
        );
        expect(screen.getByRole("button", { name: "刪除" })).toBeDisabled();
    });
});

describe("inputClass", () => {
    it("與按鈕同為 12px 圓角，左側有圖示時改用對應的內距", () => {
        expect(inputClass()).toContain("rounded-xl");
        expect(inputClass()).toContain("px-3");
        expect(inputClass({ icon: "left" })).toContain("pl-9");
        expect(inputClass({ icon: "left" })).not.toContain("px-3");
    });
});
