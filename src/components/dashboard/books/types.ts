import { dashboard as dashStr } from "@/lib/strings";

export type TypeColumn = { key: string; label: string };

export type TypeItem = {
    id: string;
    name: string;
    sort_order: number;
    columns: TypeColumn[] | null;
};

/** 分類可設定的欄位：value 為資料欄位 key，defaultLabel 為選取時預填的顯示名稱 */
export const AVAILABLE_COLUMNS = [
    { value: "date", label: dashStr.books.columnsDetailed.date, defaultLabel: dashStr.books.columns.date },
    { value: "title", label: dashStr.books.columnsDetailed.title, defaultLabel: dashStr.books.columns.title },
    { value: "author", label: dashStr.books.columnsDetailed.author, defaultLabel: dashStr.books.columns.author },
    { value: "publisher", label: dashStr.books.columnsDetailed.publisher, defaultLabel: dashStr.books.columns.publisher },
    { value: "status", label: dashStr.books.columnsDetailed.status, defaultLabel: dashStr.books.columns.status },
    { value: "comment", label: dashStr.books.columnsDetailed.comment, defaultLabel: dashStr.books.columns.comment },
    { value: "edition", label: dashStr.books.columnsDetailed.edition, defaultLabel: dashStr.books.columns.edition },
    { value: "type", label: dashStr.books.columnsDetailed.type, defaultLabel: dashStr.books.columns.type },
];
