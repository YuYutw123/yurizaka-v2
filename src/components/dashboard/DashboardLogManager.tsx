"use client";

import { STORAGE_TARGET_TYPE } from "@/lib/auditTargets";
import { IconEye, IconRestore } from "@tabler/icons-react";
import { useEffect, useState, useCallback } from "react";
import {
    Table,
    Group,
    Text,
    Badge,
    ActionIcon,
    Loader,
    Pagination,
    Button,
    Modal,
    Code,
    ScrollArea
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";
import { diffJson } from "diff";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";

type AuditLog = {
    id: string;
    created_at: string;
    user_id: string;
    action_type: string;
    target_type: string;
    target_id: string;
    before_data: unknown;
    after_data: unknown;
    users?: {
        username: string | null;
        email: string;
    } | null;
};

const ACTION_COLORS: Record<string, string> = {
    CREATE: "green",
    UPDATE: "blue",
    DELETE: "red",
};

export default function DashboardLogManager() {
    const dialog = useCustomDialog();
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const limit = 20;

    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
    const [opened, { open, close }] = useDisclosure(false);
    const [rollingBack, setRollingBack] = useState<string | null>(null);

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/logs?page=${page}&limit=${limit}`);
            const json = await res.json();
            if (res.ok) {
                setLogs(json.logs || []);
                setTotal(json.total || 0);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [page, limit]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const handleRollback = async (logId: string) => {
        if (!await dialog.confirm(dashStr.logs.confirmRollback)) return;
        
        setRollingBack(logId);
        try {
            const res = await fetch("/api/admin/logs/rollback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ logId })
            });

            if (res.ok) {
                await dialog.alert(dashStr.logs.rollbackSuccess);
                fetchLogs();
            } else {
                const err = await res.json();
                await dialog.alert((err as { error?: string }).error || (err instanceof Error ? err.message : String(err)) || dashStr.logs.rollbackFailed);
            }
        } catch (err) {
            await dialog.alert(dashStr.logs.rollbackFailed);
        } finally {
            setRollingBack(null);
        }
    };

    const handleViewDetails = (log: AuditLog) => {
        setSelectedLog(log);
        open();
    };

    const totalPages = Math.ceil(total / limit);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.logs.pageTitle}</h1>
                    <p className="text-sm text-[#a48a99] mt-1">{dashStr.logs.pageDesc}</p>
                </div>
            </div>

            <div className="rounded-2xl border border-pink-100 bg-white p-4 sm:p-6 shadow-sm">
                <div className="relative overflow-x-auto">
                    {loading && logs.length === 0 ? (
                        <div className="flex h-40 items-center justify-center">
                            <Loader color="pink" />
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="flex h-40 items-center justify-center text-sm text-[#a48a99]">
                            {dashStr.logs.noLogs}
                        </div>
                    ) : (
                        <Table verticalSpacing="sm" highlightOnHover style={{ minWidth: 1000 }}>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>{dashStr.logs.tableHeaders.time}</Table.Th>
                                    <Table.Th>{dashStr.logs.tableHeaders.user}</Table.Th>
                                    <Table.Th>{dashStr.logs.tableHeaders.action}</Table.Th>
                                    <Table.Th>{dashStr.logs.tableHeaders.target}</Table.Th>
                                    <Table.Th>{dashStr.logs.tableHeaders.targetId}</Table.Th>
                                    <Table.Th>{dashStr.logs.tableHeaders.details}</Table.Th>
                                    <Table.Th className="w-24">{dashStr.logs.tableHeaders.actions}</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody className={loading ? "opacity-50 pointer-events-none" : ""}>
                                {logs.map((log) => (
                                    <Table.Tr key={log.id}>
                                        <Table.Td>
                                            <Text size="sm" c="#6b5462">
                                                {formatDate(log.created_at, "yyyy-MM-dd HH:mm:ss")}
                                            </Text>
                                        </Table.Td>
                                        <Table.Td>
                                            <Text size="sm" c="#2d1c26" fw={500}>
                                                {log.users?.username || log.users?.email || dashStr.logs.unknownUser}
                                            </Text>
                                        </Table.Td>
                                        <Table.Td>
                                            <Badge color={ACTION_COLORS[log.action_type] || "gray"} variant="light">
                                                {log.action_type}
                                            </Badge>
                                        </Table.Td>
                                        <Table.Td>
                                            <Text size="sm" c="#6b5462">{log.target_type}</Text>
                                        </Table.Td>
                                        <Table.Td>
                                            <Text size="xs" c="#a48a99" className="font-mono">
                                                {log.target_id.substring(0, 8)}...
                                            </Text>
                                        </Table.Td>
                                        <Table.Td>
                                            <ActionIcon variant="subtle" color="pink" onClick={() => handleViewDetails(log)}>
                                                <IconEye size={20} />
                                            </ActionIcon>
                                        </Table.Td>
                                        <Table.Td>
                                            {/* Storage 檔案刪除無法還原 */}
                                            {log.target_type !== STORAGE_TARGET_TYPE && (
                                                <Button
                                                    variant="light"
                                                    color="orange"
                                                    size="xs"
                                                    leftSection={<IconRestore size={20} />}
                                                    onClick={() => handleRollback(log.id)}
                                                    loading={rollingBack === log.id}
                                                    disabled={rollingBack !== null && rollingBack !== log.id}
                                                >
                                                    {dashStr.logs.rollback}
                                                </Button>
                                            )}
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
                            {dashStr.logs.totalCount(total)}
                        </div>
                        <Pagination
                            total={totalPages}
                            value={page}
                            onChange={setPage}
                            color="pink"
                        />
                    </div>
                )}
            </div>

            <Modal opened={opened} onClose={close} title={dashStr.logs.detailsTitle} size="lg" radius="md">
                {selectedLog && (
                    <ScrollArea h={400} offsetScrollbars>
                        <div className="space-y-4">
                            <div>
                                <Text size="sm" fw={600} mb={4}>{dashStr.logs.diffData}</Text>
                                <Code block className="text-xs bg-gray-50 text-gray-800 whitespace-pre">
                                    {(!selectedLog.before_data && !selectedLog.after_data) ? dashStr.logs.none : 
                                        diffJson(selectedLog.before_data || {}, selectedLog.after_data || {}).map((part, index) => {
                                            const color = part.added ? 'bg-green-100 text-green-800' :
                                                          part.removed ? 'bg-red-100 text-red-800' :
                                                          'text-gray-800';
                                            return (
                                                <span key={index} className={color}>
                                                    {part.value}
                                                </span>
                                            );
                                        })
                                    }
                                </Code>
                            </div>
                            <div>
                                <Text size="sm" fw={600} mb={4}>{dashStr.logs.beforeData}</Text>
                                <Code block className="text-xs bg-gray-50 text-gray-800">
                                    {selectedLog.before_data ? JSON.stringify(selectedLog.before_data, null, 2) : dashStr.logs.none}
                                </Code>
                            </div>
                            <div>
                                <Text size="sm" fw={600} mb={4}>{dashStr.logs.afterData}</Text>
                                <Code block className="text-xs bg-gray-50 text-gray-800">
                                    {selectedLog.after_data ? JSON.stringify(selectedLog.after_data, null, 2) : dashStr.logs.none}
                                </Code>
                            </div>
                        </div>
                    </ScrollArea>
                )}
            </Modal>
        </div>
    );
}
