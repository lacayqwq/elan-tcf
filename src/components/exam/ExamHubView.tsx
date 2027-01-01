import React, { useState } from 'react';
import {
  BookOpenText,
  ChevronRight,
  Clock,
  Headphones,
  NotebookPen,
  Play,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { CefrLevel, ExamAttempt, TcfQuestion, TcfSection } from '../../types';
import { ALL_TCF_QUESTIONS } from '../../data/banks';
import { SECTION_META } from '../../utils/tcfScoring';
import { useApp } from '../../context/AppContext';

export interface ActiveExamConfig {
  title: string;
  mode: 'mock' | 'practice';
  questions: TcfQuestion[];
  timeLimitSec?: number;
}

interface ExamHubViewProps {
  onStartExam: (config: ActiveExamConfig) => void;
  onViewReport: (attempt: ExamAttempt) => void;
  onOpenMistakes: () => void;
}

function sampleBySection(section: TcfSection, count: number): TcfQuestion[] {
  const pool = ALL_TCF_QUESTIONS.filter((q) => q.section === section);
  // Stratified ordering from A1 -> C1 so mock exam feels like authentic TCF progression!
  const order: Record<string, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };
  if (count >= pool.length) return [...pool].sort((a, b) => order[a.level] - order[b.level]);

  const byLevel = (['A1', 'A2', 'B1', 'B2', 'C1'] as Exclude<CefrLevel, 'A0'>[]).map((lvl) =>
    pool.filter((q) => q.level === lvl).sort(() => Math.random() - 0.5)
  );
  const picked: TcfQuestion[] = [];
  // Pick at least 1 from each tier first
  for (const bucket of byLevel) {
    if (bucket.length > 0 && picked.length < count) picked.push(bucket.shift()!);
  }
  const rest = byLevel.flat().sort(() => Math.random() - 0.5);
  while (picked.length < count && rest.length > 0) {
    picked.push(rest.shift()!);
  }
  return picked.sort((a, b) => order[a.level] - order[b.level]);
}

export const ExamHubView: React.FC<ExamHubViewProps> = ({
  onStartExam,
  onViewReport,
  onOpenMistakes,
}) => {
  const { state, unresolvedMistakesCount } = useApp();
  const [practiceLevel, setPracticeLevel] = useState<'ALL' | Exclude<CefrLevel, 'A0'>>('ALL');
  const [practiceMode, setPracticeMode] = useState<'practice' | 'mock'>('practice');

  const startDiagnosticMock = () => {
    const co = sampleBySection('CO', 8);
    const msl = sampleBySection('MSL', 8);
    const ce = sampleBySection('CE', 8);
    const questions = [...co, ...msl, ...ce];
    if (questions.length === 0) return;
    onStartExam({
      title: 'TCF TP 全真诊断模考 (24题)',
      mode: 'mock',
      questions,
      timeLimitSec: 25 * 60,
    });
  };

  const startSectionDrill = (section: TcfSection) => {
    const filtered = ALL_TCF_QUESTIONS.filter(
      (q) => q.section === section && (practiceLevel === 'ALL' || q.level === practiceLevel)
    );
    if (filtered.length === 0) return;
    const levelLabel = practiceLevel === 'ALL' ? '全级别' : practiceLevel;
    onStartExam({
      title: `${SECTION_META[section].label} (${section}) · ${levelLabel}`,
      mode: practiceMode,
      questions: filtered,
      timeLimitSec: practiceMode === 'mock' ? Math.max(5, filtered.length) * 60 : undefined,
    });
  };

  const sectionCards: {
    id: TcfSection;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    desc: string;
  }[] = [
    {
      id: 'CO',
      icon: Headphones,
      color: 'bg-cobalt-soft text-cobalt',
      desc: '车站广播、对话、电台访谈',
    },
    {
      id: 'MSL',
      icon: SlidersHorizontal,
      color: 'bg-gold-soft text-gold',
      desc: '阴阳性、时态配合、关系代词、虚拟式',
    },
    {
      id: 'CE',
      icon: BookOpenText,
      color: 'bg-sage-soft text-sage',
      desc: '短信、公告、邮件、新闻与 B2 社论',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-ink">TCF TP 模拟测验中心</h1>
        <p className="text-sm text-ink-muted mt-0.5">
          官方必考三科：听力 29 题 (25m) · 语言结构 18 题 (15m) · 阅读 29 题 (45m) · B2 线 400 分
        </p>
      </div>

      {/* Diagnostic Mock Banner */}
      <section className="rounded-3xl bg-ink text-white p-6 shadow-md relative overflow-hidden">
        <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-cobalt/40 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-lg">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/15">
              <Trophy className="w-3.5 h-3.5 text-[#FDE68A]" />
              仿真考场模式 · 按 A1→C1 难度递增
            </span>
            <h2 className="text-xl md:text-2xl font-bold">全真诊断模考（CO 8 + MSL 8 + CE 8）</h2>
            <p className="text-xs md:text-sm text-white/75 leading-relaxed">
              限时 25 分钟，听力音频仿真仅播放 1 次。交卷即生成 100–699 官方量表分值与三科强弱诊断报告。
            </p>
          </div>
          <button
            type="button"
            onClick={startDiagnosticMock}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta text-white font-bold px-6 py-3.5 text-sm hover:opacity-95 shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>开始限时模考</span>
          </button>
        </div>
      </section>

      {/* Section Practice Controls */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="text-lg font-bold text-ink">分科专项刷题（共 {ALL_TCF_QUESTIONS.length} 题题库）</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-xl bg-surface p-1 border border-border text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPracticeMode('practice')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  practiceMode === 'practice' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
                }`}
              >
                练习（即看解析）
              </button>
              <button
                type="button"
                onClick={() => setPracticeMode('mock')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  practiceMode === 'mock' ? 'bg-card text-terracotta shadow-xs' : 'text-ink-muted'
                }`}
              >
                考试（交卷出分）
              </button>
            </div>
          </div>
        </div>

        {/* Difficulty pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setPracticeLevel(lvl)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                practiceLevel === lvl
                  ? 'bg-cobalt text-white border-cobalt'
                  : 'bg-card border-border text-ink-muted hover:text-ink'
              }`}
            >
              {lvl === 'ALL' ? '全部难度' : lvl}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {sectionCards.map((sec) => {
            const Icon = sec.icon;
            const count = ALL_TCF_QUESTIONS.filter(
              (q) => q.section === sec.id && (practiceLevel === 'ALL' || q.level === practiceLevel)
            ).length;
            return (
              <button
                key={sec.id}
                type="button"
                disabled={count === 0}
                onClick={() => startSectionDrill(sec.id)}
                className="text-left rounded-2xl bg-card border border-border p-5 hover:border-cobalt/50 transition-all shadow-xs flex flex-col justify-between gap-4 cursor-pointer disabled:opacity-45"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${sec.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-surface text-ink-muted">
                      {count} 题
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-ink">
                    {sec.id} · {SECTION_META[sec.id].label}
                  </h3>
                  <p className="text-xs text-ink-muted mt-1 leading-relaxed">{sec.desc}</p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt">
                  <span>开始专项训练</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mistake Book Card */}
      <button
        type="button"
        onClick={onOpenMistakes}
        className="w-full text-left rounded-2xl bg-card border border-border p-5 hover:border-terracotta/50 transition-all flex items-center justify-between gap-4 shadow-xs cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-terracotta-soft text-terracotta flex items-center justify-center shrink-0">
            <NotebookPen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-ink">我的错题本</h3>
              {unresolvedMistakesCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-terracotta text-white">
                  {unresolvedMistakesCount} 题待巩固
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              自动汇总课程与模考答错的题目，可标记已掌握或呼叫 AI 导师精讲。
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-ink-muted shrink-0" />
      </button>

      {/* Exam History */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">历史模考记录</h2>
        {state.examHistory.length === 0 ? (
          <div className="rounded-2xl bg-card border border-border p-6 text-center text-sm text-ink-muted">
            还没有模考记录，完成一次全真诊断或分科测验后将在这里生成趋势档案。
          </div>
        ) : (
          <div className="rounded-2xl bg-card border border-border divide-y divide-border/70 overflow-hidden">
            {state.examHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onViewReport(item)}
                className="w-full text-left px-5 py-4 flex items-center justify-between gap-3 hover:bg-paper/60 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-sm font-bold text-ink truncate">{item.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface text-ink-muted">
                      {item.mode === 'mock' ? '限时模考' : '专项练习'}
                    </span>
                  </div>
                  <div className="text-xs text-ink-muted mt-1 flex items-center gap-3">
                    <span>{new Date(item.createdAt).toLocaleDateString('zh-CN')}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {Math.max(1, Math.round(item.durationSec / 60))} 分钟
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div
                      className={`text-lg font-bold ${
                        item.overallScore >= 400 ? 'text-sage' : 'text-cobalt'
                      }`}
                    >
                      {item.overallScore}
                    </div>
                    <div className="text-[11px] font-semibold text-ink-muted">{item.overallCefr}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
