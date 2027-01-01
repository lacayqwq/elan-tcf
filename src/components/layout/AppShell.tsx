import React from 'react';
import { BookOpen, ClipboardCheck, Flame, Headphones, Layers, Moon, Sparkles, Sun, User } from 'lucide-react';
import { MainTab } from '../../types';
import { useApp } from '../../context/AppContext';
import { CURRICULUM } from '../../data/curriculum';

interface AppShellProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  onOpenAiTutor: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: MainTab;
  label: string;
  desktopLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'learn', label: '路线', desktopLabel: '学习路线', icon: BookOpen },
  { id: 'vocab', label: '词变', desktopLabel: '词卡与变位', icon: Layers },
  { id: 'listen', label: '听练', desktopLabel: '听力特训', icon: Headphones },
  { id: 'exam', label: '模考', desktopLabel: 'TCF 模考', icon: ClipboardCheck },
  { id: 'profile', label: '我的', desktopLabel: '统计与设置', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onChangeTab,
  onOpenAiTutor,
  children,
}) => {
  const {
    state,
    estimatedCefr,
    estimatedTcfScore,
    dueVocabCount,
    unresolvedMistakesCount,
    updateTheme,
  } = useApp();

  const lessonPct = Math.round((state.completedLessons.length / CURRICULUM.length) * 100);
  const prefersDark =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const isDarkActive = state.theme === 'dark' || (state.theme === 'system' && prefersDark);

  const toggleTheme = () => {
    updateTheme(isDarkActive ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 bg-card border-r border-border sticky top-0 h-screen p-5">
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => onChangeTab('learn')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-cobalt text-white flex items-center justify-center shadow-sm relative overflow-hidden">
              <span className="font-fr text-xl font-bold leading-none">É</span>
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-terracotta" />
            </div>
            <div>
              <div className="font-fr text-lg font-bold tracking-tight text-ink leading-tight">
                Élan TCF
              </div>
              <div className="text-[11px] font-medium text-ink-muted">零基础 → TCF TP B2</div>
            </div>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface cursor-pointer transition-colors"
            title="切换浅色 / 深色主题"
            aria-label="切换主题"
          >
            {isDarkActive ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'vocab' && dueVocabCount > 0
                ? dueVocabCount
                : item.id === 'exam' && unresolvedMistakesCount > 0
                  ? unresolvedMistakesCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-cobalt-soft text-cobalt'
                    : 'text-ink-muted hover:bg-surface hover:text-ink'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{item.desktopLabel}</span>
                </span>
                {badge > 0 && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      active ? 'bg-cobalt text-white' : 'bg-terracotta-soft text-terracotta'
                    }`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* B2 Readiness Card */}
        <div className="rounded-2xl bg-paper border border-border p-4 mb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              当前估分
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
              {estimatedCefr}
            </span>
          </div>
          <div className="flex items-baseline gap-1 mb-2.5">
            <span className="text-2xl font-bold text-ink">{estimatedTcfScore}</span>
            <span className="text-xs text-ink-muted">/ 699（目标 400+）</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cobalt to-sage transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, Math.round((estimatedTcfScore / 500) * 100)))}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-gold" />
              {state.streakDays} 天连胜
            </span>
            <span>课程 {lessonPct}%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAiTutor}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-cobalt text-white py-2.5 text-sm font-medium hover:bg-cobalt-dark transition-colors shadow-sm cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>问 AI 导师</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 bg-paper/92 backdrop-blur-md border-b border-border/80 px-4 py-2.5 pt-safe flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cobalt text-white flex items-center justify-center relative">
              <span className="font-fr text-base font-bold leading-none">É</span>
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-terracotta" />
            </div>
            <div>
              <div className="font-fr text-sm font-bold leading-tight text-ink">Élan TCF</div>
              <div className="text-[10px] text-ink-muted">
                {estimatedCefr} · 目标 B2
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center gap-1 rounded-full bg-gold-soft border border-gold/25 px-2.5 py-1 text-xs font-semibold text-gold">
              <Flame className="w-3.5 h-3.5" />
              <span>{state.streakDays}</span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-full bg-surface text-ink-muted hover:text-ink border border-border cursor-pointer"
              aria-label="切换主题"
            >
              {isDarkActive ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenAiTutor}
              className="inline-flex items-center gap-1 rounded-full bg-cobalt-soft text-cobalt px-2.5 py-1 text-xs font-semibold border border-cobalt/15 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>导师</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 py-5 md:py-8 pb-28 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 compact tabs) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-md border-t border-border pb-safe px-1 pt-1.5 grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge =
            item.id === 'vocab' && dueVocabCount > 0
              ? dueVocabCount
              : item.id === 'exam' && unresolvedMistakesCount > 0
                ? unresolvedMistakesCount
                : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
                active ? 'text-cobalt' : 'text-ink-muted'
              }`}
            >
              <div
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  active ? 'bg-cobalt-soft' : ''
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
              {badge > 0 && (
                <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-terracotta text-white text-[9px] font-bold flex items-center justify-center">
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
