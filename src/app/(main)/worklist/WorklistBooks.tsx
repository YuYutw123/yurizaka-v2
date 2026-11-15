"use client";

// 1. 引入 HoverCard 元件
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Box, Card, Center, Group, HoverCard, Image, SimpleGrid, Stack, Table, Text } from "@mantine/core";
import type { BookRecord, SortOption } from "@/types/book";
import BookmarkButton, { checkIsLoggedIn, getGlobalIsLoggedIn } from "@/components/books/BookmarkButton";
import { worklist as wlStr } from "@/lib/strings";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import TableLoadingOverlay from "@/components/ui/TableLoadingOverlay";
import OverflowTooltip from "@/components/ui/OverflowTooltip";

const EDITION_BADGE_COLORS = ["pink", "violet", "grape", "blue", "cyan", "teal", "green", "yellow", "orange", "red", "gray"] as const;

import { formatDate } from "@/lib/utils";

function getEditionBadgeColor(edition: string | null) {
    if (!edition) return "pink";

    let hash = 0;
    for (let i = 0; i < edition.length; i += 1) {
        hash = (hash * 31 + edition.charCodeAt(i)) >>> 0;
    }

    return EDITION_BADGE_COLORS[hash % EDITION_BADGE_COLORS.length];
}

function BookGridCard({ book, isLoggedIn }: { book: BookRecord; isLoggedIn?: boolean }) {
    const { id } = book;
    const detailsHref = `/books/${book.isbn ? encodeURIComponent(book.isbn) : id?.substring(0, 8)}`;
    return (
        <Card radius="md" padding="md" className="border border-[#f3d5e4] bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-200 h-full relative rounded-2xl">
            {book.id && (
                <div className="absolute right-3 top-3 z-10">
                    <BookmarkButton bookId={book.id} size="sm" isLoggedIn={isLoggedIn} />
                </div>
            )}
            <Group align="flex-start" wrap="nowrap" gap="md">
                {/* Grid 模式也同步加上 HoverCard 放大鏡效果；沒有封面時不保留封面空間，文字直接佔滿卡片 */}
                {book.image_url && (
                    <HoverCard shadow="md" openDelay={100} closeDelay={100} width={220} position="right-start">
                        <HoverCard.Target>
                            <Box w={88} h={124} className="cursor-zoom-in">
                                <Image
                                    src={book.image_url}
                                    alt={book.title ?? "book cover"}
                                    w="100%"
                                    h="100%"
                                    radius="md"
                                />
                            </Box>
                        </HoverCard.Target>
                        <HoverCard.Dropdown p={4} className="border-[#f3d5e4] bg-white">
                            <Image
                                src={book.image_url}
                                alt={book.title ?? "book cover enlarged"}
                                radius="md"
                                w="100%"
                            />
                        </HoverCard.Dropdown>
                    </HoverCard>
                )}
                <Stack gap={6} className="min-w-0 flex-1 px-4">
                    <OverflowTooltip label={book.title ?? wlStr.unknownTitle} className="block min-w-0">
                        {detailsHref ? (
                            <Link href={detailsHref} className="min-w-0">
                                <Text data-truncate fw={800} c="#2d1c26" lineClamp={2} className="hover:text-pink-600 transition-colors">
                                    {book.title ?? wlStr.unknownTitle}
                                </Text>
                            </Link>
                        ) : (
                            <Text data-truncate fw={800} c="#2d1c26" lineClamp={2}>
                                {book.title ?? wlStr.unknownTitle}
                            </Text>
                        )}
                    </OverflowTooltip>
                    <OverflowTooltip label={book.author ? wlStr.authorPrefix(book.author) : wlStr.authorUnknown} className="block min-w-0">
                        <Text data-truncate size="sm" c="#6b5462" lineClamp={1}>
                            {book.author ? wlStr.authorPrefix(book.author) : wlStr.authorUnknown}
                        </Text>
                    </OverflowTooltip>
                    <OverflowTooltip label={book.publisher ? wlStr.publisherPrefix(book.publisher) : wlStr.publisherUnknown} className="block min-w-0">
                        <Text data-truncate size="sm" c="#6b5462" lineClamp={2}>
                            {book.publisher ? wlStr.publisherPrefix(book.publisher) : wlStr.publisherUnknown}
                        </Text>
                    </OverflowTooltip>
                    {book.publish_date ? (
                        <Text size="xs" c="#a48a99">
                            {wlStr.publishDatePrefix(formatDate(book.publish_date))}
                        </Text>
                    ) : null}
                </Stack>
            </Group>
        </Card>
    );
}

type WorklistBooksProps = {
    books: BookRecord[];
    viewMode: "grid" | "list";
    sortOption?: string;
    onSort?: (col: string) => void;
    isLoading?: boolean;
    columns?: { key: string; label: string }[] | null;
};

function SortIcon({ col, sortOption }: { col: string; sortOption?: string }) {
    const isAsc = sortOption === `${col}-asc`;
    const isDesc = sortOption === `${col}-desc`;
    const isActive = isAsc || isDesc;

    return (
        <span className={`inline-flex flex-col ml-1 gap-[1px] leading-none ${isActive ? "text-pink-500" : "text-[#c9a8b8]"}`}>
            <svg
                className={`w-2.5 h-2.5 transition-opacity ${isAsc ? "opacity-100" : "opacity-40"}`}
                viewBox="0 0 10 6" fill="currentColor"
            >
                <path d="M5 0L10 6H0L5 0Z" />
            </svg>
            <svg
                className={`w-2.5 h-2.5 transition-opacity ${isDesc ? "opacity-100" : "opacity-40"}`}
                viewBox="0 0 10 6" fill="currentColor"
            >
                <path d="M5 6L0 0H10L5 6Z" />
            </svg>
        </span>
    );
}

export default function WorklistBooks({ books, viewMode, sortOption, onSort, isLoading, columns }: WorklistBooksProps): React.ReactElement | null {
    const [userLoggedIn, setUserLoggedIn] = useState<boolean>(() => {
        return getGlobalIsLoggedIn() ?? false;
    });

    useEffect(() => {
        let mounted = true;
        checkIsLoggedIn().then((loggedIn) => {
            if (mounted) {
                setUserLoggedIn(loggedIn);
            }
        });
        return () => {
            mounted = false;
        };
    }, []);

    const defaultColumns = [
        { key: "title", label: wlStr.tableHeaders.title },
        { key: "edition", label: wlStr.tableHeaders.edition },
        { key: "author", label: wlStr.tableHeaders.author },
        { key: "publisher", label: wlStr.tableHeaders.publisher },
        { key: "date", label: wlStr.tableHeaders.publishDate },
    ];
    const displayCols = columns && columns.length > 0 ? columns : defaultColumns;

    if (viewMode === "grid") {
        if (isLoading) {
            return (
                <Center py="xl" className="min-h-[200px]">
                    <div className="flex flex-col items-center gap-2 text-center">
                        <span className="h-10 w-10 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500" />
                        <p className="text-sm font-semibold text-pink-600">{wlStr.loadingPlaceholder}</p>
                    </div>
                </Center>
            );
        }
        return (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                {books.map((book, index) => (
                    <BookGridCard key={`${book.title ?? "book"}-${index}`} book={book} isLoggedIn={userLoggedIn} />
                ))}
            </SimpleGrid>
        );
    }

    function handleSort(col: string) {
        if (!onSort) return;
        const isAsc = sortOption === `${col}-asc`;
        onSort(isAsc ? `${col}-desc` : `${col}-asc`);
    }

    function SortableTh({ col, children, style, w }: { col: string; children: React.ReactNode; style?: React.CSSProperties; w?: number }) {
        const isActive = sortOption?.startsWith(col) ?? false;
        return (
            <Table.Th
                w={w}
                style={{ ...style, cursor: onSort ? "pointer" : "default", userSelect: "none" }}
                onClick={onSort ? () => handleSort(col) : undefined}
                className={`transition-colors ${isActive ? "text-pink-600" : "hover:text-pink-500"}`}
            >
                <span className="inline-flex items-center gap-0.5">
                    {children}
                    <SortIcon col={col} sortOption={sortOption} />
                </span>
            </Table.Th>
        );
    }

    return (
        <div className="rounded-2xl border border-[#f3d5e4] bg-white shadow-sm overflow-hidden p-2 sm:p-4">
            {!isLoading && books.length > 0 && (
                <div className="mb-3 flex sm:hidden items-center justify-center gap-2 text-xs text-[#6b5462]">
                    <span className="inline-flex h-5 items-center rounded-full border border-[#f3d5e4] bg-pink-50/50 px-2.5 font-semibold text-pink-600 shadow-sm">
                        {wlStr.scrollHint}
                    </span>
                    <span>{wlStr.tableScrollHint}</span>
                    <span aria-hidden="true" className="tracking-widest text-[#c9a8b8]">
                        ← →
                    </span>
                </div>
            )}
            <Table.ScrollContainer minWidth={500}>
                <div className="relative min-h-[200px]">
                    <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th w={60}>{wlStr.tableHeaders.cover}</Table.Th>
                                {displayCols.map((col) => {
                                    if (col.key === "title") {
                                        return (
                                            <SortableTh key={col.key} col="title" style={{ whiteSpace: "nowrap", minWidth: 160 }}>
                                                {col.label}
                                            </SortableTh>
                                        );
                                    }
                                    if (col.key === "date") {
                                        return (
                                            <SortableTh key={col.key} col="publish-date" style={{ whiteSpace: "nowrap", minWidth: 80 }}>
                                                {col.label}
                                            </SortableTh>
                                        );
                                    }
                                    if (col.key === "author") {
                                        return (
                                            <SortableTh key={col.key} col="author" style={{ whiteSpace: "nowrap", minWidth: 40 }}>
                                                {col.label}
                                            </SortableTh>
                                        );
                                    }
                                    if (col.key === "publisher") {
                                        return (
                                            <SortableTh key={col.key} col="publisher" style={{ whiteSpace: "nowrap", minWidth: 80 }}>
                                                {col.label}
                                            </SortableTh>
                                        );
                                    }
                                    return (
                                        <Table.Th key={col.key} style={{ whiteSpace: "nowrap", minWidth: 80 }}>
                                            {col.label}
                                        </Table.Th>
                                    );
                                })}
                                {userLoggedIn && (
                                    <Table.Th w={80} style={{ textAlign: "right" }}>{wlStr.tableHeaders.bookmark}</Table.Th>
                                )}
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody className={isLoading && books.length > 0 ? "opacity-40 pointer-events-none transition-opacity duration-200" : ""}>
                            {books.map((book, index) => (
                                <Table.Tr key={`${book.title ?? "book"}-${index}`}>
                                    <Table.Td>
                                        {book.image_url ? (
                                            <HoverCard shadow="xl" openDelay={100} closeDelay={100} width={180} position="right">
                                                <HoverCard.Target>
                                                    <Box w={40} h={56} className="cursor-zoom-in">
                                                        <Image
                                                            src={book.image_url}
                                                            alt={book.title ?? "book cover"}
                                                            w="100%"
                                                            h="100%"
                                                            radius="sm"
                                                        />
                                                    </Box>
                                                </HoverCard.Target>
                                                <HoverCard.Dropdown p={4} className="border-[#f3d5e4] bg-white">
                                                    <Image
                                                        src={book.image_url}
                                                        alt={book.title ?? "book cover enlarged"}
                                                        radius="md"
                                                        w="100%"
                                                    />
                                                </HoverCard.Dropdown>
                                            </HoverCard>
                                        ) : (
                                            <div className="w-10 h-14 shrink-0">
                                                <BookCoverPlaceholder size="xs" />
                                            </div>
                                        )}
                                    </Table.Td>
                                    {displayCols.map((col) => {
                                        switch (col.key) {
                                            case "title":
                                                return (
                                                    <Table.Td key={col.key}>
                                                        <Link
                                                            href={`/books/${book.isbn ? encodeURIComponent(book.isbn) : book.id?.substring(0, 8)}`}
                                                            className="hover:text-pink-600 transition-colors"
                                                        >
                                                            <Text fw={600}>
                                                                {book.title ?? wlStr.unknownTitle}
                                                            </Text>
                                                        </Link>
                                                    </Table.Td>
                                                );
                                            case "date":
                                                return (
                                                    <Table.Td key={col.key}>
                                                        {book.publish_date ? formatDate(book.publish_date) : "—"}
                                                    </Table.Td>
                                                );
                                            case "author":
                                                return (
                                                    <Table.Td key={col.key}>
                                                        {book.author ?? "—"}
                                                    </Table.Td>
                                                );
                                            case "publisher":
                                                return (
                                                    <Table.Td key={col.key}>
                                                        {book.publisher ?? "—"}
                                                    </Table.Td>
                                                );
                                            case "edition":
                                                return (
                                                    <Table.Td key={col.key} style={{ whiteSpace: "nowrap" }}>
                                                        {book.edition ? (
                                                            <Badge variant="light" color={getEditionBadgeColor(book.edition)} tt="none" style={{ whiteSpace: "nowrap" }}>
                                                                {book.edition}
                                                            </Badge>
                                                        ) : "—"}
                                                    </Table.Td>
                                                );
                                            case "type":
                                                return (
                                                    <Table.Td key={col.key}>
                                                        <Group gap={4}>
                                                            {book.types && book.types.length > 0 ? (
                                                                book.types.map((t, idx) => {
                                                                    const name = typeof t === "string" ? t : t.name;
                                                                    return (
                                                                        <OverflowTooltip key={idx} label={name} target=".mantine-Badge-label">
                                                                            <Badge variant="outline" color="pink" size="sm">
                                                                                {name}
                                                                            </Badge>
                                                                        </OverflowTooltip>
                                                                    );
                                                                })
                                                            ) : "—"}
                                                        </Group>
                                                    </Table.Td>
                                                );
                                            case "status":
                                                return (
                                                    <Table.Td key={col.key}>
                                                        {book.status ?? "—"}
                                                    </Table.Td>
                                                );
                                            case "comment":
                                                return (
                                                    <Table.Td key={col.key} className="max-w-xs truncate">
                                                        {book.comment ?? "—"}
                                                    </Table.Td>
                                                );
                                            default:
                                                return <Table.Td key={col.key}>—</Table.Td>;
                                        }
                                    })}
                                    {userLoggedIn && (
                                        <Table.Td style={{ textAlign: "right" }}>
                                            {book.id && <BookmarkButton bookId={book.id} size="sm" isLoggedIn={userLoggedIn} />}
                                        </Table.Td>
                                    )}
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                    <TableLoadingOverlay visible={!!isLoading} />
                </div>
            </Table.ScrollContainer >
        </div>
    );
}