import React from 'react';
import { TrendingUp } from 'lucide-react';
import { ExamAttempt } from '../../types';

interface ScoreTrendChartProps {
  history: ExamAttempt[];
}

export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({ history }) => {
  // Show chronological oldest -> newest (max 12 points)
  const points = [...history].reverse().slice(-12);

  if (points.length === 0) {
    return (
      <div className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-2">
        <h2 className="text-base font-bold text-ink flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cobalt" />
          TCF 模考分数趋势
        </h2>
        <div className="rounded-2xl bg-paper border border-border p-6 text-center text-xs text-ink-muted">
          完成任意测验或限时模考后，这里会绘制你的 100–699 进步曲线并标出 B2（400分）目标线。
        </div>
      </div>
    );
  }

  const W = 560;
  const H = 200;
  const padL = 38;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxY = 699;

  const xAt = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  const yAt = (score: number) => padT + innerH - (Math.max(0, Math.min(maxY, score)) / maxY) * innerH;

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.overallScore).toFixed(1)}`)
    .join(' ');

  const areaD =
    points.length >= 2
      ? `${pathD} L ${xAt(points.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const b2Y = yAt(400);
  const ticks = [100, 200, 300, 400, 500, 699];

  return (
    <div className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cobalt" />
          TCF 模考分数趋势
        </h2>
        <span className="text-[11px] text-ink-muted">
          最近 {points.length} 次 · 虚线为 B2 达标线 (400分)
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[320px] h-auto">
          {/* Grid lines */}
          {ticks.map((t) => {
            const y = yAt(t);
            const isB2 = t === 400;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={isB2 ? '#D95D39' : 'currentColor'}
                  strokeOpacity={isB2 ? 0.85 : 0.1}
                  strokeDasharray={isB2 ? '5 4' : undefined}
                  strokeWidth={isB2 ? 1.5 : 1}
                  className={isB2 ? '' : 'text-ink-muted'}
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize={10}
                  fill="currentColor"
                  className={isB2 ? 'text-terracotta font-bold' : 'text-ink-muted'}
                >
                  {t}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {areaD && (
            <path d={areaD} fill="currentColor" className="text-cobalt" fillOpacity={0.08} />
          )}

          {/* Trend line */}
          {points.length >= 2 && (
            <path
              d={pathD}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-cobalt"
            />
          )}

          {/* Data dots & labels */}
          {points.map((p, i) => {
            const cx = xAt(i);
            const cy = yAt(p.overallScore);
            const reachedB2 = p.overallScore >= 400;
            const d = new Date(p.createdAt);
            const label = `${d.getMonth() + 1}/${d.getDate()}`;
            return (
              <g key={p.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={4.5}
                  fill="currentColor"
                  className={reachedB2 ? 'text-sage' : 'text-cobalt'}
                />
                <circle cx={cx} cy={cy} r={2} fill="#FFFFFF" />
                <text
                  x={cx}
                  y={cy - 9}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={700}
                  fill="currentColor"
                  className={reachedB2 ? 'text-sage' : 'text-ink'}
                >
                  {p.overallScore}
                </text>
                <text
                  x={cx}
                  y={H - 12}
                  textAnchor="middle"
                  fontSize={9.5}
                  fill="currentColor"
                  className="text-ink-muted"
                >
                  {label}
                </text>
              </g>
            );
          })}

          <text
            x={W - padR}
            y={b2Y - 5}
            textAnchor="end"
            fontSize={9}
            fontWeight={700}
            fill="#D95D39"
          >
            B2 目标线
          </text>
        </svg>
      </div>
    </div>
  );
};
