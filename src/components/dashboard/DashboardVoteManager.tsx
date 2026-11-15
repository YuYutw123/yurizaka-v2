"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal, MultiSelect, NumberInput, Switch, Table, TextInput, Textarea } from "@mantine/core";
import { IconExternalLink, IconMessages, IconPencil, IconPlus, IconRefresh, IconTrash } from "@tabler/icons-react";
import VoteNotesModal from "./votes/VoteNotesModal";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Chip from "@/components/ui/Chip";
import IconButton from "@/components/ui/IconButton";
import RunningLoader from "@/components/ui/RunningLoader";
import { inputClass } from "@/components/ui/fieldStyles";
import { VoteStatusChip, votePeriodText } from "@/components/votes/VoteCampaignCard";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDateTime } from "@/lib/utils";
import { DEFAULT_VOTE_LIMIT, MAX_VOTE_LIMIT, MAX_VOTE_TEXT_LENGTH, MAX_VOTE_TITLE_LENGTH, voteHref } from "@/lib/voteConfig";
import type { AdminVoteCampaign } from "@/types/vote";

const voteStr = dashStr.votes;
const JSON_HEADERS = { "Content-Type": "application/json" };

type FormState = {
    /** 編輯中的活動 ID；新增時為 null */
    id: string | null;
    title: string;
    text: string;
    voteLimit: number | string;
    /** datetime-local 的值（台灣時間），空字串代表未設定 */
    start: string;
    end: string;
    isPublic: boolean;
    /** 可投票的書籍分類 ID；空陣列代表不限 */
    bookTypeIds: string[];
};

const EMPTY_FORM: FormState = { id: null, title: "", text: "", voteLimit: DEFAULT_VOTE_LIMIT, start: "", end: "", isPublic: true, bookTypeIds: [] };

/** ISO 時間 → datetime-local 的值（固定以台灣時間呈現，與活動頁顯示一致） */
const toLocalInput = (iso: string | null): string => formatDateTime(iso).replace(" ", "T");
/** datetime-local 的值（台灣時間）→ 帶時區的 ISO 字串 */
const fromLocalInput = (value: string): string | null => (value ? `${value}:00+08:00` : null);

async function readMessage(res: Response, fallback: string): Promise<string> {
    const data = (await res.json().catch(() => null)) as { message?: string } | null;
    return data?.message ?? fallback;
}

/** 後台：投票活動的新增、設定與刪除（僅 admin） */
export default function DashboardVoteManager() {
    const dialog = useCustomDialog();
    const [campaigns, setCampaigns] = useState<AdminVoteCampaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [form, setForm] = useState<FormState | null>(null);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    /** 正在管理留言的活動 */
    const [notesCampaign, setNotesCampaign] = useState<AdminVoteCampaign | null>(null);
    /** 書籍分類選項（value 為分類 ID） */
    const [typeOptions, setTypeOptions] = useState<{ value: string; label: string }[]>([]);

    useEffect(() => {
        fetch("/api/books/types")
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { types?: { id: string; type: string }[] } | null) => setTypeOptions((data?.types ?? []).map((t) => ({ value: t.id, label: t.type }))))
            .catch(() => {});
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(false);
        try {
            const res = await fetch("/api/admin/votes", { cache: "no-store" });
            if (!res.ok) throw new Error(String(res.status));
            const data = (await res.json()) as { campaigns: AdminVoteCampaign[] };
            setCampaigns(data.campaigns);
        } catch {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const openForm = (next: FormState) => {
        setFormError(null);
        setForm(next);
    };
    const edit = (campaign: AdminVoteCampaign) =>
        openForm({
            id: campaign.id,
            title: campaign.title ?? "",
            text: campaign.text,
            voteLimit: campaign.voteLimit,
            start: toLocalInput(campaign.startTime),
            end: toLocalInput(campaign.endTime),
            isPublic: campaign.isPublic,
            bookTypeIds: campaign.bookTypeIds,
        });

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form || saving) return;
        setSaving(true);
        setFormError(null);
        try {
            const res = await fetch(form.id ? `/api/admin/votes/${form.id}` : "/api/admin/votes", {
                method: form.id ? "PATCH" : "POST",
                headers: JSON_HEADERS,
                body: JSON.stringify({
                    title: form.title,
                    text: form.text,
                    voteLimit: typeof form.voteLimit === "number" ? form.voteLimit : Number(form.voteLimit),
                    startTime: fromLocalInput(form.start),
                    endTime: fromLocalInput(form.end),
                    isPublic: form.isPublic,
                    bookTypeIds: form.bookTypeIds,
                }),
            });
            if (!res.ok) {
                setFormError(await readMessage(res, voteStr.saveFailed));
                return;
            }
            setForm(null);
            await load();
        } catch {
            setFormError(voteStr.saveFailed);
        } finally {
            setSaving(false);
        }
    };

    const remove = async (campaign: AdminVoteCampaign) => {
        // 已有人投票時要明確告知選票會一起永久刪除
        const message =
            campaign.voterCount > 0 ? voteStr.confirmDeleteWithVotes(campaign.title || "", campaign.voterCount) : voteStr.confirmDelete(campaign.title || "");
        if (!(await dialog.confirm(message, voteStr.confirmDeleteTitle))) return;
        setDeletingId(campaign.id);
        try {
            const res = await fetch(`/api/admin/votes/${campaign.id}`, { method: "DELETE" });
            if (!res.ok) {
                await dialog.alert(await readMessage(res, voteStr.deleteFailed));
                return;
            }
            await load();
        } catch {
            await dialog.alert(voteStr.deleteFailed);
        } finally {
            setDeletingId(null);
        }
    };

    const busy = loading || deletingId !== null;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-brand-text">{voteStr.pageTitle}</h1>
                    <p className="mt-1 text-sm text-brand-soft">{voteStr.pageDesc}</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button size="sm" icon={<IconRefresh size={16} />} onClick={load} disabled={busy}>
                        {voteStr.refresh}
                    </Button>
                    <Button size="sm" variant="primary" icon={<IconPlus size={16} />} onClick={() => openForm(EMPTY_FORM)} disabled={busy}>
                        {voteStr.create}
                    </Button>
                </div>
            </div>

            <div className="rounded-2xl border border-pink-100 bg-white p-4 shadow-sm sm:p-6">
                {loading ? (
                    <RunningLoader size="sm" className="py-12" />
                ) : loadError ? (
                    <EmptyState message={voteStr.loadFailed} />
                ) : campaigns.length === 0 ? (
                    <EmptyState message={voteStr.empty} />
                ) : (
                    <div className="relative overflow-x-auto">
                        <Table verticalSpacing="sm" highlightOnHover style={{ minWidth: 800 }}>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{voteStr.tableHeaders.title}</Table.Th>
                                    <Table.Th>{voteStr.tableHeaders.status}</Table.Th>
                                    <Table.Th>{voteStr.tableHeaders.period}</Table.Th>
                                    <Table.Th>{voteStr.tableHeaders.voteLimit}</Table.Th>
                                    <Table.Th>{voteStr.tableHeaders.bookTypes}</Table.Th>
                                    <Table.Th>{voteStr.tableHeaders.voters}</Table.Th>
                                    <Table.Th className="w-44">{voteStr.tableHeaders.actions}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {campaigns.map((campaign) => (
                                    <Table.Tr key={campaign.id}>
                                        <Table.Td>
                                            <span className="font-semibold text-brand-text">{campaign.title}</span>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <VoteStatusChip status={campaign.status} />
                                                {!campaign.isPublic && <Chip tone="danger">{voteStr.hidden}</Chip>}
                                            </div>
                                        </Table.Td>
                                        <Table.Td className="whitespace-nowrap text-sm text-brand-muted">{votePeriodText(campaign)}</Table.Td>
                                        <Table.Td className="text-sm text-brand-muted">{voteStr.voteLimitValue(campaign.voteLimit)}</Table.Td>
                                        <Table.Td
                                            className="text-sm text-brand-muted"
                                            title={campaign.bookTypeIds.map((id) => typeOptions.find((t) => t.value === id)?.label ?? id).join("、") || undefined}
                                        >
                                            {campaign.bookTypeIds.length > 0 ? voteStr.bookTypesCount(campaign.bookTypeIds.length) : voteStr.bookTypesAll}
                                        </Table.Td>
                                        <Table.Td className="text-sm text-brand-muted">{voteStr.votersValue(campaign.voterCount)}</Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-1.5">
                                                <a
                                                    href={voteHref(campaign.id)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={voteStr.view}
                                                    aria-label={voteStr.view}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-border bg-white text-brand-soft shadow-sm transition hover:border-pink-300 hover:bg-pink-50 hover:text-pink-600"
                                                >
                                                    <IconExternalLink size={16} />
                                                </a>
                                                <IconButton label={voteStr.manageNotes} disabled={busy} onClick={() => setNotesCampaign(campaign)}>
                                                    <IconMessages size={16} />
                                                </IconButton>
                                                <IconButton label={voteStr.edit} disabled={busy} onClick={() => edit(campaign)}>
                                                    <IconPencil size={16} />
                                                </IconButton>
                                                <IconButton
                                                    label={voteStr.delete}
                                                    tone="danger"
                                                    loading={deletingId === campaign.id}
                                                    disabled={busy}
                                                    onClick={() => remove(campaign)}
                                                >
                                                    <IconTrash size={16} />
                                                </IconButton>
                                            </div>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </div>
                )}
            </div>

            <VoteNotesModal campaign={notesCampaign} onClose={() => setNotesCampaign(null)} />

            <Modal
                opened={form !== null}
                onClose={() => !saving && setForm(null)}
                title={form?.id ? voteStr.formEditTitle : voteStr.formCreateTitle}
                size="lg"
                centered
                classNames={{ title: "font-bold! text-brand-text!" }}
            >
                {form && (
                    <form onSubmit={save} className="flex flex-col gap-4">
                        <TextInput
                            label={voteStr.fieldTitle}
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.currentTarget.value })}
                            maxLength={MAX_VOTE_TITLE_LENGTH}
                            required
                            disabled={saving}
                            data-autofocus
                        />
                        <Textarea
                            label={voteStr.fieldText}
                            description={voteStr.fieldTextHint}
                            value={form.text}
                            onChange={(e) => setForm({ ...form, text: e.currentTarget.value })}
                            maxLength={MAX_VOTE_TEXT_LENGTH}
                            autosize
                            minRows={3}
                            maxRows={10}
                            disabled={saving}
                        />
                        <NumberInput
                            label={voteStr.fieldVoteLimit}
                            value={form.voteLimit}
                            onChange={(value) => setForm({ ...form, voteLimit: value })}
                            min={1}
                            max={MAX_VOTE_LIMIT}
                            allowDecimal={false}
                            allowNegative={false}
                            required
                            disabled={saving}
                            className="sm:w-48"
                        />
                        <MultiSelect
                            label={voteStr.fieldBookTypes}
                            description={voteStr.fieldBookTypesHint}
                            placeholder={form.bookTypeIds.length === 0 ? voteStr.fieldBookTypesPlaceholder : undefined}
                            data={[
                                ...typeOptions,
                                // 已設定但分類清單裡找不到的 ID（分類被刪除）仍然列出，才不會在儲存時被默默拿掉
                                ...form.bookTypeIds.filter((id) => !typeOptions.some((t) => t.value === id)).map((id) => ({ value: id, label: id })),
                            ]}
                            value={form.bookTypeIds}
                            onChange={(value) => setForm({ ...form, bookTypeIds: value })}
                            searchable
                            clearable
                            disabled={saving}
                            comboboxProps={{ withinPortal: true }}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-sm font-medium text-brand-text">
                                {voteStr.fieldStart}
                                <input
                                    type="datetime-local"
                                    value={form.start}
                                    onChange={(e) => setForm({ ...form, start: e.target.value })}
                                    disabled={saving}
                                    className={inputClass()}
                                />
                            </label>
                            <label className="flex flex-col gap-1 text-sm font-medium text-brand-text">
                                {voteStr.fieldEnd}
                                <input
                                    type="datetime-local"
                                    value={form.end}
                                    min={form.start || undefined}
                                    onChange={(e) => setForm({ ...form, end: e.target.value })}
                                    disabled={saving}
                                    className={inputClass()}
                                />
                            </label>
                        </div>
                        <p className="-mt-2 text-xs text-brand-soft">{voteStr.fieldTimeHint}</p>
                        <Switch
                            label={voteStr.fieldPublic}
                            description={voteStr.fieldPublicHint}
                            checked={form.isPublic}
                            onChange={(e) => setForm({ ...form, isPublic: e.currentTarget.checked })}
                            disabled={saving}
                        />

                        {formError && (
                            <p role="alert" className="text-sm text-rose-600">
                                {formError}
                            </p>
                        )}

                        <div className="flex justify-end gap-2 border-t border-brand-line pt-4">
                            <Button size="sm" onClick={() => setForm(null)} disabled={saving}>
                                {voteStr.cancel}
                            </Button>
                            <Button size="sm" variant="primary" type="submit" loading={saving}>
                                {voteStr.save}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
}
