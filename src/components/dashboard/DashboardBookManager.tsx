"use client";

import Link from "next/link";
import { Tabs } from "@mantine/core";
import { IconBook2, IconCategory, IconPlus } from "@tabler/icons-react";
import BooksTab from "./books/BooksTab";
import CategoriesTab from "./books/CategoriesTab";
import { useBookTypes } from "./books/useBookTypes";
import { dashboard as dashStr } from "@/lib/strings";

export default function DashboardBookManager() {
    const { types, setTypes, loading: loadingTypes, refetch: refetchTypes } = useBookTypes();

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-brand-text">{dashStr.books.pageTitle}</h1>
                    <p className="text-sm text-brand-soft mt-1">{dashStr.books.pageDesc}</p>
                </div>
                <Link
                    href="/dashboard/books/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 w-fit"
                >
                    <IconPlus size={20} />
                    <span>{dashStr.books.addBook}</span>
                </Link>
            </div>

            <Tabs defaultValue="books" color="pink" variant="outline" radius="lg">
                <Tabs.List className="bg-white rounded-t-xl px-2 pt-2 border-b-0 mb-4">
                    <Tabs.Tab value="books" className="font-semibold" leftSection={<IconBook2 size={20} />}>
                        {dashStr.books.booksList}
                    </Tabs.Tab>
                    <Tabs.Tab value="categories" className="font-semibold" leftSection={<IconCategory size={20} />}>
                        {dashStr.books.categoriesTitle}
                    </Tabs.Tab>
                </Tabs.List>

                <Tabs.Panel value="books">
                    <BooksTab types={types} />
                </Tabs.Panel>
                <Tabs.Panel value="categories">
                    <CategoriesTab types={types} loading={loadingTypes} setTypes={setTypes} refetch={refetchTypes} />
                </Tabs.Panel>
            </Tabs>
        </div>
    );
}
