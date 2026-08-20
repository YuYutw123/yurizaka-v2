"use client";

import Link from "next/link";
import { useEffect, useState, useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
    Table,
    Group,
    Text,
    Badge,
    ActionIcon,
    Menu,
    TextInput,
    Loader,
    Select,
    Pagination,
    Tabs,
    NumberInput,
    Button
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import { getEditionBadgeColor } from "@/lib/utils";
import type { BookRecord } from "@/types/book";
import { dashboard as dashStr } from "@/lib/strings";

// Import Drag and Drop sensor libraries
import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { IconGripVertical } from "@tabler/icons-react";

const AVAILABLE_COLUMNS = [
    { value: "date", label: dashStr.books.columnsDetailed.date, defaultLabel: dashStr.books.columns.date },
    { value: "title", label: dashStr.books.columnsDetailed.title, defaultLabel: dashStr.books.columns.title },
    { value: "author", label: dashStr.books.columnsDetailed.author, defaultLabel: dashStr.books.columns.author },
    { value: "publisher", label: dashStr.books.columnsDetailed.publisher, defaultLabel: dashStr.books.columns.publisher },
    { value: "status", label: dashStr.books.columnsDetailed.status, defaultLabel: dashStr.books.columns.status },
    { value: "comment", label: dashStr.books.columnsDetailed.comment, defaultLabel: dashStr.books.columns.comment },
    { value: "edition", label: dashStr.books.columnsDetailed.edition, defaultLabel: dashStr.books.columns.edition },
    { value: "type", label: dashStr.books.columnsDetailed.type, defaultLabel: dashStr.books.columns.type },
];

type TypeItem = {
    id: string;
    name: string;
    sort_order: number;
    columns: { key: string; label: string }[] | null;
};

type SortableRowProps = {
    type: TypeItem;
    onEdit: (type: TypeItem) => void;
    onDelete: (id: string, name: string) => void;
    deletingId: string | null;
};

function SortableRowWrapper({ type, onEdit, onDelete, deletingId }: SortableRowProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: type.id,
    });

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    const colsText = (type.columns || [])
        .map(c => `${c.label} (${c.key})`)
        .join("、 ");

    return (
        <Table.Tr
            ref={setNodeRef}
            style={style}
            className={isDragging ? "bg-pink-50/50" : ""}
        >
            <Table.Td style={{ width: 40 }}>
                <button
                    type="button"
                    className="cursor-grab text-[#a48a99] p-1 hover:text-pink-600 transition"
                    aria-label={dashStr.carousel.dragSortLabel(type.name)}
                    {...listeners}
                    {...attributes}
                >
                    <IconGripVertical size={16} />
                </button>
            </Table.Td>
            <Table.Td className="font-semibold text-[#2d1c26]">{type.name}</Table.Td>
            <Table.Td style={{ width: 80 }}>{type.sort_order}</Table.Td>
            <Table.Td className="text-xs text-[#6b5462] max-w-md truncate" title={colsText}>
                {colsText || "—"}
            </Table.Td>
            <Table.Td style={{ width: 100 }}>
                <Group gap="xs" wrap="nowrap">
                    <ActionIcon
                        variant="subtle"
                        color="pink"
                        title={dashStr.books.editCategory}
                        onClick={() => onEdit(type)}
                    >
                        <EditRoundedIcon fontSize="small" />
                    </ActionIcon>
                    <ActionIcon
                        variant="subtle"
                        color="red"
                        title={dashStr.books.delete}
                        onClick={() => onDelete(type.id, type.name)}
                        disabled={deletingId === type.id}
                    >
                        <DeleteRoundedIcon fontSize="small" />
                    </ActionIcon>
                </Group>
            </Table.Td>
        </Table.Tr>
    );
}

export default function DashboardBookManager() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [books, setBooks] = useState<BookRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    const [typesList, setTypesList] = useState<TypeItem[]>([]);
    const [loadingTypes, setLoadingTypes] = useState(true);
    const [editingType, setEditingType] = useState<TypeItem | null>(null);
    const [categoryName, setCategoryName] = useState("");
    const [categoryOrderNum, setCategoryOrderNum] = useState(0);
    const [formColumns, setFormColumns] = useState<{ key: string; label: string }[]>([]);
    const [deletingTypeId, setDeletingTypeId] = useState<string | null>(null);
    const [savingCategory, setSavingCategory] = useState(false);
    const [reorderingCategory, setReorderingCategory] = useState(false);

    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 20;
    const search = searchParams.get("search") || "";
    const sort = searchParams.get("sort") || "dateDesc";
    const selectedType = searchParams.get("type") || "";

    const [localSearch, setLocalSearch] = useState(search);
    const [debouncedSearch] = useDebouncedValue(localSearch, 400);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor)
    );

    const updateQueryParams = useCallback(
        (updates: Record<string, string | number | null>) => {
            const params = new URLSearchParams(searchParams.toString());
            Object.entries(updates).forEach(([key, val]) => {
                if (val === null || val === "") params.delete(key);
                else params.set(key, String(val));
            });
            router.replace(`${pathname}?${params.toString()}`);
        },
        [pathname, router, searchParams]
    );

    useEffect(() => {
        if (debouncedSearch !== search) {
            updateQueryParams({ search: debouncedSearch, page: 1 });
        }
    }, [debouncedSearch, search, updateQueryParams]);

    const fetchBooks = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
                ...(search ? { search } : {}),
                ...(selectedType ? { type: selectedType } : {}),
            });

            let apiSort = "publish-date-desc";
            if (sort === "dateAsc") apiSort = "publish-date-asc";
            if (sort === "titleAsc") apiSort = "title-asc";
            if (sort === "titleDesc") apiSort = "title-desc";
            params.set("sort", apiSort);

            const res = await fetch(`/api/books?${params.toString()}`);
            const json = await res.json();
            if (res.ok) {
                setBooks(json.books || []);
                setTotal(json.total || 0);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [page, limit, search, sort, selectedType]);

    useEffect(() => {
        fetchBooks();
    }, [fetchBooks]);

    const fetchTypes = useCallback(async () => {
        setLoadingTypes(true);
        try {
            const res = await fetch("/api/books/types");
            const json = await res.json();
            if (res.ok) {
                setTypesList(json.allTypes || []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingTypes(false);
        }
    }, []);

    useEffect(() => {
        fetchTypes();
    }, [fetchTypes]);

    const handleDelete = async (book: BookRecord) => {
        if (!confirm(dashStr.books.deleteConfirm(book.title || dashStr.books.unknownTitle))) {
            return;
        }

        try {
            const res = await fetch(`/api/books/${book.id}`, { method: "DELETE" });
            if (res.ok) {
                fetchBooks();
            } else {
                const err = await res.json();
                alert((err as { error?: string }).error || dashStr.books.deleteFailed);
            }
        } catch (err) {
            alert(dashStr.books.deleteFailed);
        }
    };

    const resetCategoryForm = () => {
        setEditingType(null);
        setCategoryName("");
        setCategoryOrderNum(0);
        setFormColumns([]);
    };

    const handleSaveCategory = async () => {
        if (!categoryName.trim()) {
            alert(dashStr.books.categoryRequireTitle);
            return;
        }

        setSavingCategory(true);
        try {
            const payload = {
                name: categoryName.trim(),
                sort_order: categoryOrderNum,
                columns: formColumns,
            };

            const url = editingType ? `/api/books/types/${editingType.id}` : "/api/books/types";
            const method = editingType ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                resetCategoryForm();
                fetchTypes();
                router.refresh();
            } else {
                const err = await res.json();
                alert((err as { error?: string }).error || dashStr.books.categorySaveFailed);
            }
        } catch (err) {
            alert(dashStr.books.categorySaveFailed);
        } finally {
            setSavingCategory(false);
        }
    };

    const handleDeleteCategory = async (id: string, name: string) => {
        if (!confirm(dashStr.books.deleteCategoryConfirm(name))) {
            return;
        }

        setDeletingTypeId(id);
        try {
            const res = await fetch(`/api/books/types/${id}`, { method: "DELETE" });
            if (res.ok) {
                fetchTypes();
                router.refresh();
            } else {
                const err = await res.json();
                alert((err as { error?: string }).error || dashStr.books.categoryDeleteFailed);
            }
        } catch (err) {
            alert(dashStr.books.categoryDeleteFailed);
        } finally {
            setDeletingTypeId(null);
        }
    };

    const handleEditType = (type: TypeItem) => {
        setEditingType(type);
        setCategoryName(type.name);
        setCategoryOrderNum(type.sort_order);
        setFormColumns(type.columns || []);
        const el = document.getElementById("category-form-card");
        el?.scrollIntoView({ behavior: "smooth" });
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = typesList.findIndex((item) => item.id === active.id);
        const newIndex = typesList.findIndex((item) => item.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const nextList = arrayMove(typesList, oldIndex, newIndex);
        setTypesList(nextList);

        setReorderingCategory(true);
        try {
            const res = await fetch("/api/books/types/reorder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderedIds: nextList.map((item) => item.id) }),
            });
            if (res.ok) {
                fetchTypes();
                router.refresh();
            } else {
                alert(dashStr.books.categoryUpdateSortFailed);
                fetchTypes();
            }
        } catch (err) {
            alert(dashStr.books.categoryUpdateSortFailed);
            fetchTypes();
        } finally {
            setReorderingCategory(false);
        }
    };

    const totalPages = Math.ceil(total / limit);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.books.pageTitle}</h1>
                    <p className="text-sm text-[#a48a99] mt-1">{dashStr.books.pageDesc}</p>
                </div>
                <Link
                    href="/dashboard/books/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 w-fit"
                >
                    <AddRoundedIcon fontSize="small" />
                    <span>{dashStr.books.addBook}</span>
                </Link>
            </div>

            <Tabs defaultValue="books" color="pink" variant="outline" radius="lg">
                <Tabs.List className="bg-white rounded-t-xl px-2 pt-2 border-b-0 mb-4">
                    <Tabs.Tab value="books" className="font-semibold" leftSection={<MenuBookRoundedIcon fontSize="small" />}>
                        {dashStr.books.booksList}
                    </Tabs.Tab>
                    <Tabs.Tab value="categories" className="font-semibold" leftSection={<CategoryRoundedIcon fontSize="small" />}>
                        {dashStr.books.categoriesTitle}
                    </Tabs.Tab>
                </Tabs.List>

                {/* ── Tab 1: Books Management */}
                <Tabs.Panel value="books">
                    <div className="rounded-2xl border border-pink-100 bg-white p-4 sm:p-6 shadow-sm">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
                            <TextInput
                                placeholder={dashStr.books.searchPlaceholder}
                                leftSection={<SearchRoundedIcon fontSize="small" className="text-pink-300" />}
                                value={localSearch}
                                onChange={(e) => setLocalSearch(e.currentTarget.value)}
                                className="w-full sm:max-w-md"
                                radius="md"
                            />

                            <Group gap="sm">
                                <Select
                                    placeholder={dashStr.books.filterTypePlaceholder}
                                    value={selectedType === "" ? null : selectedType}
                                    onChange={(val) => updateQueryParams({ type: val || "", page: 1 })}
                                    data={[
                                        { value: "", label: dashStr.books.filterTypeAll },
                                        ...typesList.map((t) => ({ value: t.name, label: t.name }))
                                    ]}
                                    className="w-32 sm:w-40"
                                    radius="md"
                                />
                                <Select
                                    placeholder={dashStr.books.sortLabel}
                                    value={sort}
                                    onChange={(val) => updateQueryParams({ sort: val, page: 1 })}
                                    data={[
                                        { value: "dateDesc", label: dashStr.books.sortOptions.dateDesc },
                                        { value: "dateAsc", label: dashStr.books.sortOptions.dateAsc },
                                        { value: "titleAsc", label: dashStr.books.sortOptions.titleAsc },
                                        { value: "titleDesc", label: dashStr.books.sortOptions.titleDesc },
                                    ]}
                                    className="w-40"
                                    radius="md"
                                />
                            </Group>
                        </div>

                        <div className="relative overflow-x-auto">
                            {loading && books.length === 0 ? (
                                <div className="flex h-40 items-center justify-center">
                                    <Loader color="pink" />
                                </div>
                            ) : books.length === 0 ? (
                                <div className="flex h-40 items-center justify-center text-sm text-[#a48a99]">
                                    {dashStr.books.noBooks}
                                </div>
                            ) : (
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
                                                                <img src={book.image_url} alt="" className="w-full h-full object-cover" />
                                                            </div>
                                                        ) : (
                                                            <div className="w-8 h-12 rounded-sm bg-pink-50 border border-pink-100 flex-shrink-0 flex items-center justify-center">
                                                                <MenuBookRoundedIcon className="text-pink-200" fontSize="small" />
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
                                                    <Text size="sm" c="#6b5462" lineClamp={1}>{book.author || "—"}</Text>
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
                                                            <Text size="sm" c="#a48a99">—</Text>
                                                        )}
                                                    </Group>
                                                </Table.Td>
                                                <Table.Td>
                                                    <Text size="sm" c="#6b5462" lineClamp={1}>{book.publisher || "—"}</Text>
                                                </Table.Td>
                                                <Table.Td>
                                                    <Text size="sm" c="#6b5462">{book.publish_date || "—"}</Text>
                                                </Table.Td>
                                                <Table.Td>
                                                    {book.edition ? (
                                                        <Badge variant="light" color={getEditionBadgeColor(book.edition)} size="sm">
                                                            {book.edition}
                                                        </Badge>
                                                    ) : (
                                                        <Text size="sm" c="#a48a99">—</Text>
                                                    )}
                                                </Table.Td>
                                                <Table.Td>
                                                    <Menu position="bottom-end" withArrow>
                                                        <Menu.Target>
                                                            <ActionIcon variant="subtle" color="gray" radius="md">
                                                                <MoreVertRoundedIcon fontSize="small" />
                                                            </ActionIcon>
                                                        </Menu.Target>
                                                        <Menu.Dropdown>
                                                            <Menu.Item
                                                                leftSection={<VisibilityRoundedIcon fontSize="small" />}
                                                                component="a"
                                                                href={`/books/${book.isbn || (book.id ? book.id.split('-')[0] : '')}`}
                                                                target="_blank"
                                                            >
                                                                {dashStr.books.viewBookPage}
                                                            </Menu.Item>
                                                            <Menu.Item
                                                                leftSection={<EditRoundedIcon fontSize="small" />}
                                                                component={Link}
                                                                href={`/dashboard/books/${book.id}`}
                                                            >
                                                                {dashStr.books.edit}
                                                            </Menu.Item>
                                                            <Menu.Item
                                                                color="red"
                                                                leftSection={<DeleteRoundedIcon fontSize="small" />}
                                                                onClick={() => handleDelete(book)}
                                                            >
                                                                {dashStr.books.delete}
                                                            </Menu.Item>
                                                        </Menu.Dropdown>
                                                    </Menu>
                                                </Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            )}
                        </div>

                        {totalPages > 1 && (
                            <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-pink-50 pt-4 sm:flex-row">
                                <div className="text-sm text-[#a48a99]">
                                    {dashStr.books.totalCount(total, limit)}
                                </div>
                                <Pagination
                                    total={totalPages}
                                    value={page}
                                    onChange={(p: number) => updateQueryParams({ page: p })}
                                    color="pink"
                                />
                            </div>
                        )}
                    </div>
                </Tabs.Panel>

                {/* ── Tab 2: Category Management */}
                <Tabs.Panel value="categories" className="space-y-6">
                    <div id="category-form-card" className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm space-y-4 scroll-mt-6">
                        <h2 className="text-lg font-bold text-[#2d1c26] mb-4">
                            {editingType ? dashStr.books.editCategory : dashStr.books.addCategory}
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextInput
                                label={dashStr.books.categoryNameLabel}
                                placeholder={dashStr.books.categoryNamePlaceholder}
                                value={categoryName}
                                onChange={(e) => setCategoryName(e.target.value)}
                                required
                                radius="md"
                            />
                            <NumberInput
                                label={dashStr.books.categorySortLabel}
                                placeholder={dashStr.books.categorySortPlaceholder}
                                value={categoryOrderNum}
                                onChange={(val) => setCategoryOrderNum(typeof val === 'number' ? val : 0)}
                                min={0}
                                radius="md"
                            />
                        </div>

                        <div className="border-t border-pink-50 pt-3">
                            <div className="text-md font-bold text-[#2d1c26] mb-2">
                                {dashStr.books.categoryColumnsLabel}
                            </div>
                            <div className="space-y-2 max-w-2xl">
                                {formColumns.map((col, index) => (
                                    <Group key={index} gap="xs" align="flex-end">
                                        <Select
                                            label={index === 0 ? dashStr.books.categoryColumnKey : undefined}
                                            value={col.key}
                                            onChange={(val) => {
                                                const next = [...formColumns];
                                                const selectedKey = val || "title";
                                                next[index].key = selectedKey;
                                                const defaultLabel = AVAILABLE_COLUMNS.find(k => k.value === selectedKey)?.defaultLabel || "";
                                                next[index].label = defaultLabel;
                                                setFormColumns(next);
                                            }}
                                            data={AVAILABLE_COLUMNS}
                                            radius="md"
                                            className="flex-1"
                                        />
                                        <TextInput
                                            label={index === 0 ? dashStr.books.categoryColumnName : undefined}
                                            value={col.label}
                                            onChange={(e) => {
                                                const newCols = [...formColumns];
                                                newCols[index].label = e.target.value;
                                                setFormColumns(newCols);
                                            }}
                                            placeholder={dashStr.books.categoryColumnNamePlaceholder}
                                            radius="md"
                                            className="flex-1"
                                            required
                                        />
                                        <ActionIcon
                                            variant="subtle"
                                            color="red"
                                            onClick={() => {
                                                const next = formColumns.filter((_, i) => i !== index);
                                                setFormColumns(next);
                                            }}
                                            radius="md"
                                            className="mb-[3px]"
                                        >
                                            <DeleteRoundedIcon fontSize="small" />
                                        </ActionIcon>
                                    </Group>
                                ))}
                            </div>
                            <Button
                                variant="light"
                                color="pink"
                                onClick={() => setFormColumns([...formColumns, { key: "title", label: dashStr.books.columns.title }])}
                                mt="md"
                                radius="md"
                            >
                                {dashStr.books.addCategoryColumn}
                            </Button>
                        </div>

                        <Group justify="flex-end" className="pt-2">
                            {editingType && (
                                <Button
                                    variant="subtle"
                                    color="gray"
                                    radius="md"
                                    onClick={resetCategoryForm}
                                >
                                    {dashStr.books.cancel}
                                </Button>
                            )}
                            <Button
                                color="pink"
                                radius="md"
                                onClick={handleSaveCategory}
                                loading={savingCategory}
                                disabled={!categoryName.trim()}
                            >
                                {editingType ? dashStr.books.saveCategory : dashStr.books.addCategory}
                            </Button>
                        </Group>
                    </div>

                    <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm space-y-4">
                        <Group justify="space-between" align="center">
                            <div>
                                <h2 className="text-lg font-bold text-[#2d1c26] mb-2">
                                    {dashStr.books.categoryListAndSort}
                                </h2>
                                <p className="text-sm text-[#6b5462] mb-4">
                                    {dashStr.books.categorySortHint}
                                </p>
                            </div>
                            {reorderingCategory && (
                                <Text size="sm" c="dimmed">{dashStr.books.categorySavingSort}</Text>
                            )}
                        </Group>

                        {loadingTypes && typesList.length === 0 ? (
                            <div className="flex h-30 items-center justify-center">
                                <Loader color="pink" />
                            </div>
                        ) : typesList.length === 0 ? (
                            <div className="text-center p-6 text-[#6b5462] border border-dashed rounded-lg">
                                {dashStr.books.noCategories}
                            </div>
                        ) : (
                            <div className="relative overflow-x-auto">
                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragEnd={handleDragEnd}
                                >
                                    <Table verticalSpacing="sm" style={{ minWidth: 800 }}>
                                        <Table.Thead>
                                            <Table.Tr>
                                                <Table.Th style={{ width: 40 }} />
                                                <Table.Th>{dashStr.books.columns.title}</Table.Th>
                                                <Table.Th style={{ width: 80 }}>{dashStr.books.columns.order}</Table.Th>
                                                <Table.Th>{dashStr.books.columns.listLabel}</Table.Th>
                                                <Table.Th style={{ width: 100 }}>{dashStr.books.columns.actions}</Table.Th>
                                            </Table.Tr>
                                        </Table.Thead>
                                        <Table.Tbody>
                                            <SortableContext
                                                items={typesList.map((t) => t.id)}
                                                strategy={verticalListSortingStrategy}
                                            >
                                                {typesList.map((type) => (
                                                    <SortableRowWrapper
                                                        key={type.id}
                                                        type={type}
                                                        onEdit={handleEditType}
                                                        onDelete={handleDeleteCategory}
                                                        deletingId={deletingTypeId}
                                                    />
                                                ))}
                                            </SortableContext>
                                        </Table.Tbody>
                                    </Table>
                                </DndContext>
                            </div>
                        )}
                    </div>
                </Tabs.Panel>
            </Tabs>
        </div>
    );
}
