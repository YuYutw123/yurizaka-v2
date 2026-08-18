import { ActionIcon, Group, Title } from "@mantine/core";
import { IconLayoutGrid, IconList } from "@tabler/icons-react";
import type { ViewMode } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";

type FeedToolbarProps = {
    view: ViewMode;
    onViewChange: (view: ViewMode) => void;
    title?: React.ReactNode;
};

export default function FeedToolbar({ view, onViewChange, title }: FeedToolbarProps) {
    return (
        <Group justify="space-between" align="center">
            <Title order={3} fs="sm" className="text-[#1e1220]">
                {(
                    <>
                        {homeFeed.sectionTitle} <span className="text-[#d63a7a]">{title}</span>
                    </>
                )}
            </Title>

            <div className="hidden">
                <Group gap={6} className="rounded-full border border-[#e8d0df] bg-white px-2 py-1">
                    <ActionIcon
                        variant={view === "list" ? "filled" : "subtle"}
                        color={view === "list" ? "pink" : "gray"}
                        radius="xl"
                        onClick={() => onViewChange("list")}
                        aria-label={homeFeed.viewListLabel}
                    >
                        <IconList size={18} />
                    </ActionIcon>
                    <ActionIcon
                        variant={view === "grid" ? "filled" : "subtle"}
                        color={view === "grid" ? "pink" : "gray"}
                        radius="xl"
                        onClick={() => onViewChange("grid")}
                        aria-label={homeFeed.viewGridLabel}
                    >
                        <IconLayoutGrid size={18} />
                    </ActionIcon>
                </Group>
            </div>
        </Group>
    );
}
