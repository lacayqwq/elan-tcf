import React, { useMemo, useState } from 'react';
import { DailyActivity } from '../../types';
import { getLocalDateStr } from '../../utils/storage';

interface ActivityHeatmapProps {
  activityLog: Record<string, DailyActivity>;
}

const WEEKDAY_LABELS = ['一', '', '三', '', '五', '', '日'];

function xpToLevel(xp: number): 0 | 1 | 2 | 3 | 4 {
  if (xp <= 0) return 0;
  if (xp < 20) return 1;
  if (xp < 50) return 2;
  if (xp < 90) return 3;
  return 4;
}

const CELL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-surface border-border/50',
  1: 'bg-cobalt/20 border-cobalt/25',
  2: 'bg-cobalt/45 border-cobalt/40',
  3: 'bg-cobalt/75 border-cobalt/65',
  4: 'bg-cobalt border-cobalt',
};

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ activityLog }) => {
  const { weeks, activeDays, totalXp } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Align end to Sunday of current week, start 12 weeks earlier on Monday
    const jsDay = today.getDay(); // 0=Sun..6=Sat
    const mondayOffset = jsDay === 0 ? 6 : jsDay - 1;
    const start = new Date(today);
    start.setDate(today.getDate() - mondayOffset - 11 * 7);

    const grid: { date: string; xp: number; entry?: DailyActivity; isFuture: boolean }[][] = [];
    let active = 0;
    let sumXp = 0;

    for (let w = 0; w < 12; w++) {
      const col: { date: string; xp: number; entry?: DailyActivity; isFuture: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const cur = new Date(start);
        cur.setDate(start.getDate() + w * 7 + d);
        const key = getLocalDateStr(cur);
        const entry = activityLog[key];
        const xp = entry?.xp || 0;
        const isFuture = cur.getTime() > today.getTime();
        if (!isFuture && xp > 0) {
          active += 1;
          sumXp += xp;
        }
        col.push({ date: key, xp, entry, isFuture });
      }
      grid.push(col);
    }

    return { weeks: grid, activeDays: active, totalXp: sumXp };
  }, [activityLog]);

  const [selectedDate, setSelectedDate] = useState<string>(getLocalDateStr());
  const selectedEntry = activityLog[selectedDate];

  return (
    <div className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-ink">近 12 周学习热力图</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            活跃 <strong className="text-ink">{activeDays}</strong> 天 · 累计{' '}
            <strong className="text-cobalt">{totalXp} XP</strong>
          </p>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-ink-muted">
          <span>少</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`w-3 h-3 rounded-[3px] border ${CELL_COLORS[lvl]}`}
            />
          ))}
          <span>多</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5 items-start min-w-max">
          <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] text-ink-muted leading-none">
            {WEEKDAY_LABELS.map((lbl, idx) => (
              <div key={idx} className="h-3.5 sm:h-4 flex items-center justify-end">
                {lbl}
              </div>
            ))}
          </div>

          {weeks.map((col, wi) => (
            <div key={wi} className="grid grid-rows-7 gap-1.5">
              {col.map((cell) => {
                if (cell.isFuture) {
                  return <div key={cell.date} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />;
                }
                const lvl = xpToLevel(cell.xp);
                const isSelected = cell.date === selectedDate;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedDate(cell.date)}
                    title={`${cell.date} · ${cell.xp} XP`}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] border transition-transform cursor-pointer ${
                      CELL_COLORS[lvl]
                    } ${isSelected ? 'ring-2 ring-terracotta ring-offset-1 ring-offset-card scale-110' : 'hover:scale-110'}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-paper border border-border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono font-bold text-ink">{selectedDate}</span>
        {selectedEntry && selectedEntry.xp > 0 ? (
          <div className="flex flex-wrap items-center gap-3 text-ink-muted">
            <span>
              <strong className="text-cobalt">{selectedEntry.xp}</strong> XP
            </span>
            <span>课程 {selectedEntry.lessonsDone}</span>
            <span>词卡 {selectedEntry.vocabReviewed}</span>
            <span>听练 {selectedEntry.listeningDone}</span>
          </div>
        ) : (
          <span className="text-ink-muted">当日暂无学习记录</span>
        )}
      </div>
    </div>
  );
};
