"use client";

import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { bookPath } from "@/lib/bookUrl";
import Link from "next/link";
import { ActionIcon, Badge, Group, Menu, Table, Text } from "@mantine/core";
import { IconDotsVertical, IconEye, IconPencil, IconTrash } from "@tabler/icons-react";
import { getEditionBadgeColor } from "@/lib/utils";
import type { BookRecord } from "@/types/book";
import { dashboard as dashStr } from "@/lib/strings";

type BookTableProps = {
    books: BookRecord[];
    loading: boolean;
    onDelete: (book: BookRecord) => void;
};

const EMPTY = "—";

export default function BookTable({ books, loading, onDelete }: BookTableProps) {
    return (
        <Table verticalSpacing="sm" highlightOnHover style={{ minWidth: 800 }}>
            <Table.Thead>
                <Table.Tr>
                    <Table.Th>{dashStr.books.columns.title}</Table.Th>
                    <Table.Th>{dashStr.books.columns.author}</Table.Th>
                    <Table.Th>{dashStr.books.columns.type}</Table.Th>
                    <Table.Th>{dashStr.books.columns.publisher}</Table.Th>
                    <Table.Th>{dashStr.books.columns.date}</Table.Th>
                    <Table.Th>{dashStr.books.columns.edition}</Table.Th>
                    <Table.Th className="w-32">{dashStr.books.categoryTableActions}</Table.Th>
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody className={loading ? "opacity-50 pointer-events-none" : ""}>
                {books.map((book) => (
                    <Table.Tr key={book.id}>
                        <Table.Td>
                            <Group gap="sm">
                                {book.image_url ? (
                                    <div className="w-8 h-12 rounded-sm overflow-hidden bg-pink-50 border border-pink-100 flex-shrink-0">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={book.image_url} alt="" className="w-full h-full object-cover" />
                                    </div>
                                ) : (
                                    <div className="w-8 h-12 flex-shrink-0">
                                        <BookCoverPlaceholder size="xs" className="rounded-sm" />
                                    </div>
                                )}
                                <div className="flex flex-col">
                                    <Text size="sm" fw={600} c="#2d1c26" lineClamp={1} className="max-w-[200px] md:max-w-[300px]">
                                        {book.title || dashStr.books.unknownTitle}
                                    </Text>
                                    {book.isbn && book.isbn.length >= 10 && (
                                        <Text size="xs" c="#a48a99">
                                            ISBN: {book.isbn}
                                        </Text>
                                    )}
                                </div>
                            </Group>
                        </Table.Td>
                        <Table.Td>
                            <Text size="sm" c="#6b5462" lineClamp={1}>
                                {book.author || EMPTY}
                            </Text>
                        </Table.Td>
                        <Table.Td>
                            <Group gap={4}>
                                {book.types && book.types.length > 0 ? (
                                    book.types.map((t, idx) => (
                                        <Badge key={idx} variant="outline" color="pink" size="sm">
                                            {typeof t === "string" ? t : t.name}
                                        </Badge>
                                    ))
                                ) : (
                                    <Text size="sm" c="#a48a99">
                                        {EMPTY}
                                    </Text>
                                )}
                            </Group>
                        </Table.Td>
                        <Table.Td>
                            <Text size="sm" c="#6b5462" lineClamp={1}>
                                {book.publisher || EMPTY}
                            </Text>
                        </Table.Td>
                        <Table.Td>
                            <Text size="sm" c="#6b5462">
                                {book.publish_date || EMPTY}
                            </Text>
                        </Table.Td>
                        <Table.Td>
                            {book.edition ? (
                                <Badge variant="light" color={getEditionBadgeColor(book.edition)} size="sm">
                                    {book.edition}
                                </Badge>
                            ) : (
                                <Text size="sm" c="#a48a99">
                                    {EMPTY}
                                </Text>
                            )}
                        </Table.Td>
                        <Table.Td>
                            <Menu position="bottom-end" withArrow>
                                <Menu.Target>
                                    <ActionIcon variant="subtle" color="gray" radius="md">
                                        <IconDotsVertical size={20} />
                                    </ActionIcon>
                                </Menu.Target>
                                <Menu.Dropdown>
                                    <Menu.Item
                                        leftSection={<IconEye size={20} />}
                                        component="a"
                                        href={bookPath(book) ?? "/worklist"}
                                        target="_blank"
                                    >
                                        {dashStr.books.viewBookPage}
                                    </Menu.Item>
                                    <Menu.Item leftSection={<IconPencil size={20} />} component={Link} href={`/dashboard/books/${book.id}`}>
                                        {dashStr.books.edit}
                                    </Menu.Item>
                                    <Menu.Item color="red" leftSection={<IconTrash size={20} />} onClick={() => onDelete(book)}>
                                        {dashStr.books.delete}
                                    </Menu.Item>
                                </Menu.Dropdown>
                            </Menu>
                        </Table.Td>
                    </Table.Tr>
                ))}
            </Table.Tbody>
        </Table>
    );
}
