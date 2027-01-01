import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Headphones,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { Lesson, MainTab, StudyLevel } from '../../types';
import { CURRICULUM } from '../../data/curriculum';
import { ALL_VOCABULARY } from '../../data/banks';
import { useApp } from '../../context/AppContext';
import { buildStudyPlan } from '../../utils/studyPlan';

interface LearnViewProps {
  onStartLesson: (lesson: Lesson) => void;
  onOpenPhonics: () => void;
  onNavigateTab: (tab: MainTab) => void;
}

const STAGE_META: Record<StudyLevel, { label: string; desc: string; color: string; pill: string }> = {
  A0: {
    label: 'A0 · 零基础语音破冰',
    desc: '字母、变音符号、拼读规则、联诵与第一句法语',
    color: 'border-terracotta/30',
    pill: 'bg-terracotta-soft text-terracotta',
  },
  A1: {
    label: 'A1 · 核心句型与阴阳性',
    desc: '冠词规律、être/avoir、-er 动词、数字时间与否定句',
    color: 'border-cobalt/25',
    pill: 'bg-cobalt-soft text-cobalt',
  },
  A2: {
    label: 'A2 · 时态突破与代词',
    desc: '复合过去时、未完成过去时、将来时、COD/COI',
    color: 'border-gold/30',
    pill: 'bg-gold-soft text-gold',
  },
  B1: {
    label: 'B1 · 复杂从句与逻辑',
    desc: '关系代词 qui/que/où/dont、虚拟式与条件式、y/en',
    color: 'border-sage/30',
    pill: 'bg-sage-soft text-sage',
  },
  B2: {
    label: 'B2 · TCF TP 实战冲刺',
    desc: '虚拟式进阶、CO 态度题、MSL 陷阱、CE 社论阅读',
    color: 'border-ink/20',
    pill: 'bg-ink text-white',
  },
};

const LEVELS: StudyLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];

export const LearnView: React.FC<LearnViewProps> = ({
  onStartLesson,
  onOpenPhonics,
  onNavigateTab,
}) => {
  const { state, estimatedCefr, estimatedTcfScore, nextLesson, dueVocabCount, remainingNewCardsToday } = useApp();
  const [filterLevel, setFilterLevel] = useState<'ALL' | StudyLevel>('ALL');
  const plan = buildStudyPlan(state, CURRICULUM.length, ALL_VOCABULARY.length, estimatedTcfScore);

  const xpPct = Math.min(100, Math.round((state.todayActivity.xp / state.dailyGoalXp) * 100));
  const completedCount = state.completedLessons.length;
  const visibleLevels = filterLevel === 'ALL' ? LEVELS : [filterLevel];

  const dailyTasks = [
    {
      label: '完成 1 节阶梯课',
      done: state.todayActivity.lessonsDone > 0,
      action: () => onStartLesson(nextLesson),
      cta: '去上课',
    },
    {
      label: `完成今日词卡（剩 ${remainingNewCardsToday} 新词）`,
      done: state.todayActivity.vocabReviewed >= 5,
      progress: `${Math.min(5, state.todayActivity.vocabReviewed)}/5`,
      action: () => onNavigateTab('vocab'),
      cta: '去背词',
    },
    {
      label: '完成 1 次听练或模考',
      done: state.todayActivity.drillsDone > 0 || state.todayActivity.listeningDone > 0,
      action: () => onNavigateTab('listen'),
      cta: '去听练',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-cobalt text-white p-5 md:p-7 shadow-md relative overflow-hidden">
        <div className="absolute -right-10 -top-12 w-48 h-48 rounded-full bg-white/8 blur-2xl pointer-events-none" />
        <div className="absolute right-8 -bottom-16 w-40 h-40 rounded-full bg-terracotta/30 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-lg">
            <div className="inline-flex items-center gap-2 text-xs font-medium bg-white/15 backdrop-blur-xs rounded-full px-3 py-1">
              <Target className="w-3.5 h-3.5" />
              <span>当前 {estimatedCefr} · 目标 TCF TP B2（400–499分）</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-snug">
              {completedCount === 0
                ? 'Bonjour ! 从零开始拿下法语 B2'
                : `继续推进：${nextLesson.id} ${nextLesson.title}`}
            </h1>
            <p className="text-sm text-white/82 leading-relaxed">
              {completedCount === 0
                ? '默认零基础 A0 路线：先用 5 分钟听懂字母与拼读规律，再按阶段稳步打通听、语法、读三大必考科目。'
                : `已完成 ${completedCount} / ${CURRICULUM.length} 节课程 · 今日经验 ${state.todayActivity.xp} / ${state.dailyGoalXp} XP`}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col shrink-0">
            <button
              type="button"
              onClick={() => onStartLesson(nextLesson)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-cobalt font-bold px-5 py-3.5 text-sm hover:bg-paper transition-colors shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{completedCount === 0 ? '开始第 1 课' : '继续学习'}</span>
            </button>
            <div className="rounded-xl bg-white/12 px-4 py-2 text-xs flex items-center justify-between gap-4">
              <span>今日目标</span>
              <span className="font-bold">{xpPct}%</span>
            </div>
          </div>
        </div>

        {/* XP progress bar */}
        <div className="relative mt-5 h-2 rounded-full bg-white/20 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#FDE68A] transition-all duration-500"
            style={{ width: `${Math.max(2, xpPct)}%` }}
          />
        </div>
      </section>

      {/* Phonics Lab Entry + Daily Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={onOpenPhonics}
          className="md:col-span-3 text-left rounded-2xl bg-terracotta-soft border border-terracotta/25 p-5 hover:border-terracotta/50 transition-all group cursor-pointer shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-2xl bg-terracotta text-white flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-terracotta border border-terracotta/20">
              零基础必备
            </span>
          </div>
          <h3 className="text-base font-bold text-ink mt-3 group-hover:text-terracotta transition-colors">
            A0 语音拼读实验室（点读发声）
          </h3>
          <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
            26 个法语字母 · 5 大变音符号（é è ê ë ç）· 18 条核心拼读与鼻音规则，点击即听纯正法语示范。
          </p>
          <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-terracotta">
            <span>打开交互发音板</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <div className="md:col-span-2 rounded-2xl bg-card border border-border p-4 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-gold" />
                今日微习惯
              </h3>
              <span className="text-[11px] text-ink-muted">
                待复习 {dueVocabCount} 词
              </span>
            </div>
            <ul className="space-y-2">
              {dailyTasks.map((task) => (
                <li
                  key={task.label}
                  className="flex items-center justify-between gap-2 text-xs py-1"
                >
                  <span
                    className={`flex items-center gap-2 ${
                      task.done ? 'text-sage line-through opacity-80' : 'text-ink'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        task.done ? 'text-sage' : 'text-border'
                      }`}
                    />
                    <span>{task.label}</span>
                  </span>
                  {!task.done && (
                    <button
                      type="button"
                      onClick={task.action}
                      className="shrink-0 font-semibold text-cobalt hover:underline cursor-pointer"
                    >
                      {task.progress || task.cta}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Compact Study Plan Strip */}
      <button
        type="button"
        onClick={() => onNavigateTab('profile')}
        className="w-full text-left rounded-2xl bg-card border border-border px-4 py-3.5 hover:border-cobalt/40 transition-colors flex flex-wrap items-center justify-between gap-2 shadow-xs cursor-pointer"
      >
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <span className="font-bold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
            {plan.phaseLabel}
          </span>
          <span className="text-ink font-medium">
            {plan.isDefaultHorizon
              ? `建议每天 ${plan.recommendedDailyMinutes} 分钟 · 每周 ${plan.recommendedLessonsPerWeek} 课 · 每日 ${plan.recommendedNewCardsPerDay} 新词`
              : `距考试剩 ${plan.daysLeft} 天 · 建议每日 ${plan.recommendedDailyMinutes} 分钟 / ${plan.recommendedNewCardsPerDay} 新词`}
          </span>
        </div>
        <span className="text-xs font-semibold text-cobalt inline-flex items-center gap-1">
          {plan.isDefaultHorizon ? '设置考试日期' : '查看热力图与趋势'}
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>

      {/* Filter Pills */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-lg font-bold text-ink">A0 → B2 阶梯课程路线（共 18 课）</h2>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(['ALL', ...LEVELS] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setFilterLevel(lvl)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                filterLevel === lvl
                  ? 'bg-ink text-white'
                  : 'bg-card border border-border text-ink-muted hover:text-ink'
              }`}
            >
              {lvl === 'ALL' ? '全部' : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Stage tracks */}
      <div className="space-y-5">
        {visibleLevels.map((lvl) => {
          const meta = STAGE_META[lvl];
          const lessons = CURRICULUM.filter((l) => l.level === lvl);
          const doneInStage = lessons.filter((l) => state.completedLessons.includes(l.id)).length;

          return (
            <section
              key={lvl}
              className={`rounded-2xl bg-card border ${meta.color} overflow-hidden shadow-xs`}
            >
              <div className="px-5 py-3.5 bg-paper/60 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${meta.pill}`}>
                      {lvl}
                    </span>
                    <h3 className="text-sm font-bold text-ink">{meta.label}</h3>
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{meta.desc}</p>
                </div>
                <span className="text-xs font-semibold text-ink-muted">
                  已完成 {doneInStage}/{lessons.length}
                </span>
              </div>

              <div className="divide-y divide-border/60">
                {lessons.map((lesson) => {
                  const done = state.completedLessons.includes(lesson.id);
                  const score = state.lessonScores[lesson.id];
                  const isNext = lesson.id === nextLesson.id && !done;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => onStartLesson(lesson)}
                      className={`w-full text-left px-5 py-4 flex items-center gap-4 hover:bg-paper/80 transition-colors cursor-pointer ${
                        isNext ? 'bg-cobalt-soft/35' : ''
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                          done
                            ? 'bg-sage-soft text-sage'
                            : isNext
                              ? 'bg-cobalt text-white shadow-xs'
                              : 'bg-surface text-ink-muted'
                        }`}
                      >
                        {done ? <CheckCircle2 className="w-5 h-5" /> : lesson.order}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="text-sm font-bold text-ink">{lesson.title}</span>
                          {isNext && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cobalt text-white">
                              推荐下一步
                            </span>
                          )}
                          {lesson.tcfTag && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface text-ink-muted">
                              {lesson.tcfTag}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5 truncate">{lesson.subtitle}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            约 {lesson.durationMin} 分钟
                          </span>
                          <span>+{lesson.xpReward} XP</span>
                          {done && score !== undefined && (
                            <span className="text-sage font-semibold">最高 {score}%</span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
