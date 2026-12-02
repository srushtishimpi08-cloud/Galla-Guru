import React, { useState } from 'react';
import { formatDisplayDate } from '../lib/analytics.ts';
import type { DailySalePoint, HeatmapCell, Language } from '../types/shop.ts';

interface SalesTrendChartProps {
  data: DailySalePoint[];
  language: Language;
  compact?: boolean;
}

export const SalesTrendChart: React.FC<SalesTrendChartProps> = ({
  data,
  language,
  compact = false,
}) => {
  const [range, setRange] = useState<14 | 30 | 90>(compact ? 14 : 30);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const slice = data.slice(-range);
  if (slice.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No sales data available yet.
      </div>
    );
  }

  const maxVal = Math.max(...slice.map((d) => d.amount), 100);
  const width = 640;
  const height = compact ? 180 : 220;
  const padL = 48;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const points = slice.map((d, i) => {
    const x = padL + (slice.length === 1 ? chartW / 2 : (i / (slice.length - 1)) * chartW);
    const y = padT + chartH - (d.amount / maxVal) * chartH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div>
      <div className="flex items-center justify-end gap-1 mb-3">
        {([14, 30, 90] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRange(r);
              setHoveredIdx(null);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              range === r
                ? 'bg-blue-700 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {r}d
          </button>
        ))}
      </div>

      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="ggAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((ratio) => {
            const y = padT + chartH * (1 - ratio);
            const val = Math.round(maxVal * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  ₹{val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#ggAreaFill)" />
          <path d={linePath} fill="none" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

          {points.map((p, i) => {
            const showLabel = i === 0 || i === points.length - 1 || i === Math.floor(points.length / 2);
            return (
              <g key={p.date}>
                {showLabel && (
                  <text
                    x={p.x}
                    y={height - 6}
                    textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
                    className="fill-slate-400 dark:fill-slate-500 text-[10px]"
                  >
                    {formatDisplayDate(p.date, language)}
                  </text>
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIdx === i ? 5 : 2.5}
                  className={hoveredIdx === i ? 'fill-blue-700 stroke-white stroke-2' : 'fill-blue-700/70'}
                />
                <rect
                  x={p.x - chartW / slice.length / 2}
                  y={padT}
                  width={Math.max(10, chartW / slice.length)}
                  height={chartH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {activePoint && (
          <div className="mt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-lg px-3 py-1.5">
            <span>{formatDisplayDate(activePoint.date, language)}</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              ₹{activePoint.amount.toLocaleString('en-IN')} · {activePoint.count} tx
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

interface PeakHoursHeatmapProps {
  heatmap: HeatmapCell[];
  language: Language;
}

const HEATMAP_DAYS: Record<Language, string[]> = {
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  hinglish: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  hi: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'],
  mr: ['सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'],
};

const DISPLAY_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

export const PeakHoursHeatmap: React.FC<PeakHoursHeatmapProps> = ({ heatmap, language }) => {
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

  const cellLookup: Record<string, HeatmapCell> = {};
  let maxAmount = 1;
  for (const c of heatmap) {
    cellLookup[`${c.dayIndex}-${c.hour}`] = c;
    if (c.amount > maxAmount) maxAmount = c.amount;
  }

  // Order Mon(1)..Sat(6), Sun(0)
  const dayIndices = [1, 2, 3, 4, 5, 6, 0];

  const getIntensityClass = (amt: number) => {
    if (amt <= 0) return 'bg-slate-100 dark:bg-slate-800';
    const ratio = amt / maxAmount;
    if (ratio < 0.25) return 'bg-blue-100 dark:bg-blue-950';
    if (ratio < 0.5) return 'bg-blue-300 dark:bg-blue-800';
    if (ratio < 0.75) return 'bg-blue-500 dark:bg-blue-600';
    return 'bg-blue-700 dark:bg-blue-500';
  };

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto">
        <div className="min-w-[460px]">
          <div className="grid grid-cols-[44px_repeat(15,minmax(0,1fr))] gap-1 mb-1">
            <div />
            {DISPLAY_HOURS.map((h) => (
              <div key={h} className="text-[10px] text-center text-slate-400 dark:text-slate-500 font-mono">
                {h > 12 ? `${h - 12}p` : h === 12 ? '12p' : `${h}a`}
              </div>
            ))}
          </div>

          <div className="space-y-1">
            {dayIndices.map((dayIdx, rowPos) => (
              <div key={dayIdx} className="grid grid-cols-[44px_repeat(15,minmax(0,1fr))] gap-1 items-center">
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium pr-1">
                  {HEATMAP_DAYS[language][rowPos]}
                </div>
                {DISPLAY_HOURS.map((hour) => {
                  const cell = cellLookup[`${dayIdx}-${hour}`] || {
                    dayIndex: dayIdx,
                    hour,
                    amount: 0,
                    count: 0,
                  };
                  return (
                    <button
                      key={hour}
                      type="button"
                      onMouseEnter={() => setHovered(cell)}
                      onFocus={() => setHovered(cell)}
                      aria-label={`${HEATMAP_DAYS[language][rowPos]} ${hour}:00 ₹${cell.amount}`}
                      className={`h-5 rounded-sm transition-transform hover:scale-105 cursor-pointer ${getIntensityClass(cell.amount)}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 min-h-[20px]">
        {hovered ? (
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {hovered.hour > 12 ? `${hovered.hour - 12} PM` : hovered.hour === 12 ? '12 PM' : `${hovered.hour} AM`} · ₹
            {Math.round(hovered.amount).toLocaleString('en-IN')} ({hovered.count} tx)
          </span>
        ) : (
          <span>Hover a cell to inspect hourly revenue</span>
        )}
        <div className="flex items-center gap-1">
          <span>Low</span>
          <span className="w-3 h-3 rounded-xs bg-slate-100 dark:bg-slate-800" />
          <span className="w-3 h-3 rounded-xs bg-blue-200 dark:bg-blue-900" />
          <span className="w-3 h-3 rounded-xs bg-blue-500" />
          <span className="w-3 h-3 rounded-xs bg-blue-700" />
          <span>Peak</span>
        </div>
      </div>
    </div>
  );
};

export const BestDaysList: React.FC<{ days: DailySalePoint[]; language: Language }> = ({
  days,
  language,
}) => {
  if (days.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">No sales recorded yet.</p>;
  }
  const maxAmt = Math.max(...days.map((d) => d.amount), 1);

  return (
    <div className="space-y-3">
      {days.map((d) => (
        <div key={d.date} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {formatDisplayDate(d.date, language)}
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              ₹{d.amount.toLocaleString('en-IN')} · {d.count} tx
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
              style={{ width: `${Math.round((d.amount / maxAmt) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
