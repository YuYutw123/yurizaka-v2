"use client";

import Button from "@/components/ui/Button";
import { Tabs } from "@mantine/core";
import { IconBook2, IconCategory, IconLayoutList, IconPlus } from "@tabler/icons-react";
import BooksTab from "./books/BooksTab";
import CategoriesTab from "./books/CategoriesTab";
import SeriesTab from "./books/SeriesTab";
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
                <Button
                    variant="primary"
                    size="sm"
                    href="/dashboard/books/new"
                >
                    <IconPlus size={16} />
                    <span>{dashStr.books.addBook}</span>
                </Button>
            </div>

            <Tabs defaultValue="books" color="pink" variant="outline" radius="lg">
                <Tabs.List className="bg-white rounded-t-xl px-2 pt-2 border-b-0 mb-4">
                    <Tabs.Tab value="books" className="font-semibold" leftSection={<IconBook2 size={20} />}>
                        {dashStr.books.booksList}
                    </Tabs.Tab>
                    <Tabs.Tab value="categories" className="font-semibold" leftSection={<IconCategory size={20} />}>
                        {dashStr.books.categoriesTitle}
                    </Tabs.Tab>
                    <Tabs.Tab value="series" className="font-semibold" leftSection={<IconLayoutList size={20} />}>
                        {dashStr.books.seriesTab}
                    </Tabs.Tab>
                </Tabs.List>

                <Tabs.Panel value="books">
                    <BooksTab types={types} />
                </Tabs.Panel>
                <Tabs.Panel value="categories">
                    <CategoriesTab types={types} loading={loadingTypes} setTypes={setTypes} refetch={refetchTypes} />
                </Tabs.Panel>
                <Tabs.Panel value="series">
                    <SeriesTab />
                </Tabs.Panel>
            </Tabs>
        </div>
    );
}
