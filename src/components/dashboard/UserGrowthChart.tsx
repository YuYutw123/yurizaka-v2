"use client";

import { useMemo, useState } from "react";
import { ToggleChip } from "@/components/ui/Chip";
import type { UserDailyPoint } from "@/lib/repositories/userStatsRepository";
import { dashboard as dashStr } from "@/lib/strings";

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 40 };

const RANGES = [
    { days: 7, label: dashStr.userGrowthRanges.week },
    { days: 30, label: dashStr.userGrowthRanges.month },
    { days: 90, label: dashStr.userGrowthRanges.quarter },
    { days: 180, label: dashStr.userGrowthRanges.halfYear },
    { days: 365, label: dashStr.userGrowthRanges.year },
] as const;

/** 超過 90 天改以每週一個點，避免點太密；每個點記錄該區間結束日的累計人數 */
function bucketSize(days: number): number {
    return days > 90 ? 7 : 1;
}

type Point = { date: string; total: number; added: number };

/** 累計註冊人數折線圖（純 SVG，不引入圖表套件），可切換時間範圍，滑過資料點顯示日期與人數 */
export default function UserGrowthChart({ daily, baseline }: { daily: UserDailyPoint[]; baseline: number }) {
    const [days, setDays] = useState<number>(30);
    const [hover, setHover] = useState<number | null>(null);

    const series = useMemo<Point[]>(() => {
        // 範圍之前已存在的人數是累計起點
        const start = daily.length - days;
        let running = baseline + daily.slice(0, Math.max(0, start)).reduce((sum, d) => sum + d.added, 0);
        const slice = daily.slice(Math.max(0, start));
        const size = bucketSize(days);
        const points: Point[] = [];
        // 從最新一天往回切，確保最後一個點永遠是今天
        for (let end = slice.length; end > 0; end -= size) {
            const chunk = slice.slice(Math.max(0, end - size), end);
            points.unshift({ date: chunk[chunk.length - 1].date, total: 0, added: chunk.reduce((sum, d) => sum + d.added, 0) });
        }
        for (const p of points) {
            running += p.added;
            p.total = running;
        }
        return points;
    }, [daily, baseline, days]);

    const max = Math.max(1, ...series.map((p) => p.total));
    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (series.length <= 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
    const y = (value: number) => PAD.top + innerH - (value / max) * innerH;

    const line = series.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.total)}`).join(" ");
    const area = `${line} L${x(series.length - 1)},${PAD.top + innerH} L${x(0)},${PAD.top + innerH} Z`;
    const ticks = [0, 0.5, 1].map((r) => Math.round(max * r));
    const labelEvery = Math.max(1, Math.ceil(series.length / 6));
    const active = hover !== null ? series[hover] : null;

    return (
        <div className="rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-semibold text-[#2d1c26]">{dashStr.userGrowthTitle}</h2>
                    <p className="mt-1 text-sm text-[#8c7382]">{dashStr.userGrowthDesc}</p>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label={dashStr.userGrowthRangeLabel}>
                    {RANGES.map((r) => (
                        <ToggleChip key={r.days} active={days === r.days} onClick={() => { setDays(r.days); setHover(null); }}>
                            {r.label}
                        </ToggleChip>
                    ))}
                </div>
            </div>
            <div className="relative mt-4" onMouseLeave={() => setHover(null)}>
                <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={dashStr.userGrowthTitle}>
                    {ticks.map((t) => (
                        <g key={t}>
                            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(t)} y2={y(t)} stroke="#f9eef4" />
                            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#a48a99">{t}</text>
                        </g>
                    ))}
                    <path d={area} fill="#fce7f3" opacity="0.6" />
                    <path d={line} fill="none" stroke="#ec4899" strokeWidth="2" strokeLinejoin="round" />
                    {active && hover !== null && (
                        <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="#f3d5e4" strokeDasharray="3 3" />
                    )}
                    {series.map((p, i) => (
                        <g key={p.date}>
                            <circle cx={x(i)} cy={y(p.total)} r={hover === i ? 5 : series.length > 60 ? 2 : 3.5} fill="#ec4899" />
                            {i % labelEvery === 0 && (
                                <text x={x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="#a48a99">{p.date.slice(5)}</text>
                            )}
                            {/* 較大的透明感應區，點很密時也容易 hover */}
                            <rect
                                x={x(i) - innerW / Math.max(1, series.length - 1) / 2}
                                y={PAD.top}
                                width={innerW / Math.max(1, series.length - 1)}
                                height={innerH}
                                fill="transparent"
                                onMouseEnter={() => setHover(i)}
                            />
                        </g>
                    ))}
                </svg>
                {active && hover !== null && (
                    <div
                        className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl border border-[#f3d5e4] bg-white px-3 py-2 text-xs shadow-md"
                        style={{ left: `${(x(hover) / WIDTH) * 100}%`, top: `${(y(active.total) / HEIGHT) * 100}%`, marginTop: -10 }}
                    >
                        <p className="text-[#a48a99]">{active.date}</p>
                        <p className="mt-0.5 font-semibold text-[#2d1c26]">{dashStr.userGrowthTotal(active.total)}</p>
                        <p className="text-[#6b5462]">{dashStr.userGrowthAdded(active.added, bucketSize(days) > 1)}</p>
                    </div>
                )}
            </div>
        </div>
    );
}
