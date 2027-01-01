import React, { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Clock, Target, XCircle } from 'lucide-react';
import { ExamAttempt } from '../../types';
import { ALL_TCF_QUESTIONS } from '../../data/banks';
import { getB2GapMessage, getScoreBandLabel, SECTION_META } from '../../utils/tcfScoring';
import { AudioButton } from '../common/AudioButton';
import { AiExplainCard } from '../common/AiExplainCard';

interface ExamReportProps {
  attempt: ExamAttempt;
  onBack: () => void;
  onOpenSettings: () => void;
}

export const ExamReport: React.FC<ExamReportProps> = ({ attempt, onBack, onOpenSettings }) => {
  const [filterWrongOnly, setFilterWrongOnly] = useState(false);

  const qMap = new Map(ALL_TCF_QUESTIONS.map((q) => [q.id, q]));
  const totalCorrect = attempt.answers.filter((a) => a.isCorrect).length;
  const totalCount = attempt.answers.length;
  const accuracy = totalCount > 0 ? Math.round((totalCorrect / totalCount) * 100) : 0;
  const reachedB2 = attempt.overallScore >= 400;

  const displayedAnswers = filterWrongOnly
    ? attempt.answers.filter((a) => !a.isCorrect)
    : attempt.answers;

  return (
    <div className="space-y-6 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        返回模考中心
      </button>

      {/* Score Hero Card */}
      <section className="rounded-3xl bg-card border border-border p-6 md:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-cobalt-soft text-cobalt mb-2">
              <Award className="w-3.5 h-3.5" />
              {attempt.mode === 'mock' ? '全真诊断模考报告' : '专项训练复盘报告'}
            </span>
            <h1 className="text-xl md:text-2xl font-bold text-ink">{attempt.title}</h1>
            <div className="text-xs text-ink-muted mt-1 flex flex-wrap items-center gap-3">
              <span>{new Date(attempt.createdAt).toLocaleString('zh-CN')}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                用时 {Math.max(1, Math.round(attempt.durationSec / 60))} 分钟
              </span>
              <span>
                答对 {totalCorrect}/{totalCount} ({accuracy}%)
              </span>
            </div>
          </div>

          <div className="text-left md:text-right">
            <div className="text-xs text-ink-muted">TCF 估算总分 (100–699)</div>
            <div className="flex items-baseline md:justify-end gap-1.5 mt-0.5">
              <span
                className={`text-4xl md:text-5xl font-bold ${
                  reachedB2 ? 'text-sage' : 'text-cobalt'
                }`}
              >
                {attempt.overallScore}
              </span>
              <span className="text-sm text-ink-muted">/ 699</span>
            </div>
            <span
              className={`inline-block mt-1.5 text-xs font-bold px-3 py-0.5 rounded-full ${
                reachedB2 ? 'bg-sage-soft text-sage' : 'bg-terracotta-soft text-terracotta'
              }`}
            >
              {getScoreBandLabel(attempt.overallScore)}
            </span>
          </div>
        </div>

        {/* Scale bar with B2 marker */}
        <div className="space-y-2 pt-2">
          <div className="relative h-3 rounded-full bg-surface overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                reachedB2 ? 'bg-sage' : 'bg-cobalt'
              }`}
              style={{ width: `${Math.min(100, Math.round((attempt.overallScore / 699) * 100))}%` }}
            />
            {/* 400 / 699 = 57.2% */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-terracotta"
              style={{ left: '57.2%' }}
              title="B2 达标线 (400分)"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-ink-muted">
            <span>A1 (100)</span>
            <span>A2 (200)</span>
            <span>B1 (300)</span>
            <span className="font-bold text-terracotta">B2 线 (400)</span>
            <span>C1 (500+)</span>
          </div>
        </div>

        <div className="rounded-2xl bg-paper border border-border p-4 flex items-start gap-2.5 text-sm text-ink leading-relaxed">
          <Target className="w-5 h-5 text-cobalt shrink-0 mt-0.5" />
          <span>{getB2GapMessage(attempt.overallScore)}</span>
        </div>

        {/* Section Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {attempt.sectionScores.map((s) => (
            <div key={s.section} className="rounded-2xl bg-paper border border-border p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-ink">
                  {s.section} · {SECTION_META[s.section].label}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                  {s.cefr}
                </span>
              </div>
              <div className="text-2xl font-bold text-ink mt-1">{s.score}</div>
              <div className="text-xs text-ink-muted mt-0.5">
                答对 {s.correct} / {s.total}
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-surface overflow-hidden">
                <div
                  className="h-full rounded-full bg-cobalt"
                  style={{ width: `${Math.min(100, Math.round((s.score / 699) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Review List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">逐题解析</h2>
          <div className="inline-flex rounded-xl bg-surface p-1 border border-border text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterWrongOnly(false)}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                !filterWrongOnly ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
              }`}
            >
              全部 ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterWrongOnly(true)}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                filterWrongOnly ? 'bg-card text-terracotta shadow-xs' : 'text-ink-muted'
              }`}
            >
              只看错题 ({totalCount - totalCorrect})
            </button>
          </div>
        </div>

        {displayedAnswers.map((ans, idx) => {
          const q = qMap.get(ans.questionId);
          if (!q) return null;
          return (
            <div
              key={ans.questionId}
              className="rounded-2xl bg-card border border-border p-4 md:p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center flex-wrap gap-2">
                  {ans.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-sage shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-terracotta shrink-0" />
                  )}
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-surface text-ink">
                    {q.section} · {q.level}
                  </span>
                  <span className="text-xs text-ink-muted">第 {idx + 1} 题</span>
                </div>
                {(q.audioScript || q.sentence) && (
                  <AudioButton text={q.audioScript || q.sentence || ''} size="sm" variant="ghost" />
                )}
              </div>

              {(q.audioScript || q.sentence || q.passage) && (
                <div className="rounded-xl bg-paper border border-border p-3 font-fr text-sm text-ink leading-relaxed">
                  {q.audioScript || q.sentence || q.passage}
                </div>
              )}

              <div className="text-sm font-bold text-ink">{q.prompt}</div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div
                  className={`rounded-xl px-3 py-2 border ${
                    ans.isCorrect
                      ? 'bg-sage-soft border-sage/30 text-sage'
                      : 'bg-terracotta-soft border-terracotta/30 text-terracotta'
                  }`}
                >
                  你的作答：
                  <strong>
                    {ans.selectedIndex !== null ? q.options[ans.selectedIndex] : '未作答'}
                  </strong>
                </div>
                <div className="rounded-xl px-3 py-2 bg-sage-soft/70 border border-sage/25 text-sage">
                  正确答案：<strong>{q.options[q.correctIndex]}</strong>
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">{q.explanationZh}</p>

              <AiExplainCard
                prompt={q.sentence ? `${q.prompt} ${q.sentence}` : q.prompt}
                displayFr={q.audioScript || q.passage || q.sentence}
                userAnswer={ans.selectedIndex !== null ? q.options[ans.selectedIndex] : '未作答'}
                correctAnswer={q.options[q.correctIndex]}
                explanation={q.explanationZh}
                section={`TCF ${q.section} (${q.level})`}
                onOpenSettings={onOpenSettings}
              />
            </div>
          );
        })}

        {displayedAnswers.length === 0 && (
          <div className="rounded-2xl bg-sage-soft border border-sage/25 p-8 text-center text-sm text-sage font-semibold">
            太棒了！本次测验没有错题！
          </div>
        )}
      </section>
    </div>
  );
};
