import { IconLayoutGrid, IconList } from "@tabler/icons-react";
import { segmentedGroupClass, segmentedItemClass } from "./segmentedStyles";

interface ViewToggleProps {
    viewMode: "list" | "grid";
    onChange: (mode: "list" | "grid") => void;
    listTitle?: string;
    gridTitle?: string;
    className?: string;
}

/** 列表 / 網格檢視切換 */
export default function ViewToggle({ viewMode, onChange, listTitle = "List View", gridTitle = "Grid View", className = "" }: ViewToggleProps) {
    return (
        <div className={`${segmentedGroupClass} ${className}`} role="group">
            <button
                type="button"
                onClick={() => onChange("list")}
                title={listTitle}
                aria-label={listTitle}
                aria-pressed={viewMode === "list"}
                className={segmentedItemClass(viewMode === "list", "h-7 w-7")}
            >
                <IconList size={16} />
            </button>
            <button
                type="button"
                onClick={() => onChange("grid")}
                title={gridTitle}
                aria-label={gridTitle}
                aria-pressed={viewMode === "grid"}
                className={segmentedItemClass(viewMode === "grid", "h-7 w-7")}
            >
                <IconLayoutGrid size={16} />
            </button>
        </div>
    );
}
