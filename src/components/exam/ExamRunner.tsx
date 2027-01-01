import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Headphones,
  LayoutGrid,
  Mail,
  MessageSquare,
  Newspaper,
  Send,
  XCircle,
} from 'lucide-react';
import { ExamAnswerRecord, ExamAttempt, TcfQuestion, TcfSection } from '../../types';
import { computeExamScores, SECTION_META } from '../../utils/tcfScoring';
import { AudioButton } from '../common/AudioButton';
import { AiExplainCard } from '../common/AiExplainCard';
import { stopSpeaking } from '../../utils/tts';
import { useApp } from '../../context/AppContext';

interface ExamRunnerProps {
  title: string;
  mode: 'mock' | 'practice';
  questions: TcfQuestion[];
  timeLimitSec?: number;
  onFinish: (attempt: ExamAttempt) => void;
  onExit: () => void;
  onOpenSettings: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  title,
  mode,
  questions,
  timeLimitSec,
  onFinish,
  onExit,
  onOpenSettings,
}) => {
  const { addMistake } = useApp();
  const [index, setIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [audioStatusMap, setAudioStatusMap] = useState<Record<string, 'idle' | 'playing' | 'done'>>({});
  const [revealedMap, setRevealedMap] = useState<Record<string, boolean>>({});
  const [showNav, setShowNav] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(timeLimitSec ?? 0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const current = questions[index];
  const answeredCount = Object.keys(selectedMap).length;
  const sectionsUsed = useMemo(
    () => Array.from(new Set(questions.map((q) => q.section))) as TcfSection[],
    [questions]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (timeLimitSec) {
        setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeLimitSec]);

  const submitExam = () => {
    stopSpeaking();
    const answers: ExamAnswerRecord[] = questions.map((q) => {
      const sel = selectedMap[q.id] ?? null;
      const ok = sel !== null && sel === q.correctIndex;
      if (!ok) {
        addMistake({
          source: 'exam',
          section: q.section,
          level: q.level,
          prompt: q.sentence ? `${q.prompt} ${q.sentence}` : q.prompt,
          displayFr: q.audioScript || q.passage || q.sentence,
          userAnswer: sel !== null ? q.options[sel] : '未作答',
          correctAnswer: q.options[q.correctIndex],
          explanation: q.explanationZh,
          referenceId: q.id,
        });
      }
      return { questionId: q.id, selectedIndex: sel, isCorrect: ok };
    });

    const { overallScore, overallCefr, sectionScores } = computeExamScores(questions, answers);

    const attempt: ExamAttempt = {
      id: `exam-${Date.now()}`,
      mode,
      title,
      sections: sectionsUsed,
      createdAt: Date.now(),
      durationSec: elapsedSec,
      overallScore,
      overallCefr,
      sectionScores,
      answers,
    };

    onFinish(attempt);
  };

  useEffect(() => {
    if (timeLimitSec && remainingSec === 0 && elapsedSec > 2) {
      submitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec, timeLimitSec]);

  if (!current) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl bg-card border border-border p-6 text-center shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-ink">当前测验没有可用题目</h2>
          <p className="text-sm text-ink-muted">请返回模考中心重新选择试卷或筛选难度。</p>
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
            className="w-full py-3 rounded-2xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark cursor-pointer"
          >
            返回模考中心
          </button>
        </div>
      </div>
    );
  }

  const picked = selectedMap[current.id];
  const isRevealed = mode === 'practice' && Boolean(revealedMap[current.id]);
  const audioStatus = audioStatusMap[current.id] ?? 'idle';
  const coLocked = mode === 'mock' && audioStatus === 'done';

  const finalizeActiveAudioIfMock = () => {
    if (mode === 'mock' && audioStatusMap[current.id] === 'playing') {
      setAudioStatusMap((prev) => ({ ...prev, [current.id]: 'done' }));
    }
    stopSpeaking();
  };

  const navigateTo = (targetIndex: number) => {
    finalizeActiveAudioIfMock();
    setIndex(targetIndex);
  };

  const handleRequestExit = () => {
    if (answeredCount > 0) {
      setConfirmExit(true);
    } else {
      stopSpeaking();
      onExit();
    }
  };

  const handleSelectOption = (optIdx: number) => {
    if (isRevealed) return;
    setSelectedMap((prev) => ({ ...prev, [current.id]: optIdx }));
    if (mode === 'practice') {
      setRevealedMap((prev) => ({ ...prev, [current.id]: true }));
    }
  };

  const handleAudioPlayed = () => {
    setAudioStatusMap((prev) => ({ ...prev, [current.id]: 'playing' }));
  };

  const handleAudioEnded = () => {
    setAudioStatusMap((prev) => ({
      ...prev,
      [current.id]: mode === 'mock' ? 'done' : 'idle',
    }));
  };

  const handleAudioError = () => {
    setAudioStatusMap((prev) => ({ ...prev, [current.id]: 'idle' }));
  };

  const coButtonLabel =
    mode === 'mock'
      ? audioStatus === 'done'
        ? '已播完 (1/1)'
        : audioStatus === 'playing'
          ? '正在播放…（点击结束）'
          : '播放听力音频'
      : '播放听力音频';

  const DocIcon =
    current.docType === 'sms'
      ? MessageSquare
      : current.docType === 'email'
        ? Mail
        : Newspaper;

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-card/95 backdrop-blur-md border-b border-border px-4 py-3 pt-safe">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleRequestExit}
              className="p-2 -ml-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
              aria-label="退出"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-bold text-ink truncate">{title}</div>
              <div className="text-[11px] text-ink-muted">
                第 {index + 1}/{questions.length} 题 · 已答 {answeredCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {timeLimitSec ? (
              <div
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-mono font-bold border ${
                  remainingSec < 120
                    ? 'bg-terracotta-soft text-terracotta border-terracotta/30'
                    : 'bg-surface text-ink border-border'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(remainingSec)}
              </div>
            ) : (
              <span className="hidden sm:inline text-xs font-mono text-ink-muted">
                用时 {formatTimer(elapsedSec)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowNav((s) => !s)}
              className="inline-flex items-center gap-1 rounded-xl bg-surface hover:bg-cobalt-soft px-2.5 py-1.5 text-xs font-semibold text-ink border border-border cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">题卡</span>
            </button>
          </div>
        </div>
        <div className="max-w-3xl mx-auto mt-2 h-1.5 rounded-full bg-surface overflow-hidden">
          <div
            className="h-full rounded-full bg-cobalt transition-all duration-300"
            style={{ width: `${Math.round(((index + 1) / questions.length) * 100)}%` }}
          />
        </div>
      </header>

      {/* Navigator Sheet */}
      {showNav && (
        <div className="bg-card border-b border-border px-4 py-3 animate-fade-up">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-xs text-ink-muted">快速跳转题目（蓝色为已答，高亮为当前）</div>
              <button
                type="button"
                onClick={() => setShowNav(false)}
                className="text-xs font-semibold text-cobalt hover:underline cursor-pointer shrink-0"
              >
                收起
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
              {questions.map((q, i) => {
                const answered = selectedMap[q.id] !== undefined;
                const active = i === index;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      navigateTo(i);
                      setShowNav(false);
                    }}
                    className={`w-9 h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-cobalt text-white border-cobalt'
                        : answered
                          ? 'bg-cobalt-soft text-cobalt border-cobalt/25'
                          : 'bg-paper text-ink-muted border-border'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Body */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 pb-32 space-y-5 animate-fade-up" key={current.id}>
        <div className="flex items-center flex-wrap gap-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-cobalt text-white">
            {current.section} · {SECTION_META[current.section].label}
          </span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface text-ink-muted">
            {current.level}
          </span>
          {current.scenario && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-terracotta-soft text-terracotta">
              {current.scenario}
            </span>
          )}
          {current.grammarTag && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-gold-soft text-gold">
              {current.grammarTag}
            </span>
          )}
          {mode === 'mock' && current.section === 'CO' && (
            <span className="text-[11px] font-medium text-terracotta ml-auto">
              仿真模式：听力音频仅播 1 次
            </span>
          )}
        </div>

        {/* CO Audio Player */}
        {current.section === 'CO' && current.audioScript && (
          <div className="rounded-3xl bg-card border border-border p-6 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-cobalt-soft text-cobalt mx-auto flex items-center justify-center">
              <Headphones className="w-6 h-6" />
            </div>
            <p className="text-xs text-ink-muted">
              {coLocked
                ? '本音频已播放完毕（真实 TCF CO 仅播放一次），请直接作答。'
                : mode === 'mock'
                  ? '点击下方按钮开始播放听力材料（限播 1 次）'
                  : '练习模式支持无限重播与慢速朗读'}
            </p>
            <div className="flex justify-center">
              <AudioButton
                text={current.audioScript}
                label={coButtonLabel}
                variant="primary"
                size="lg"
                showSlow={mode === 'practice'}
                disabled={coLocked}
                onPlayed={handleAudioPlayed}
                onEnded={handleAudioEnded}
                onError={handleAudioError}
              />
            </div>
            {isRevealed && (
              <div className="mt-4 text-left rounded-2xl bg-paper border border-border p-4">
                <div className="text-[11px] font-bold text-ink-muted mb-1">听力原文 Script</div>
                <p className="font-fr text-[15px] text-ink leading-relaxed">{current.audioScript}</p>
                {current.keywordsFr && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {current.keywordsFr.map((kw) => (
                      <span
                        key={kw}
                        className="font-fr text-[11px] px-2 py-0.5 rounded bg-cobalt-soft text-cobalt"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MSL Sentence Card */}
        {current.section === 'MSL' && current.sentence && (
          <div className="rounded-3xl bg-card border border-border p-6 shadow-xs">
            <p className="font-fr text-xl md:text-2xl font-bold text-ink leading-relaxed">
              {current.sentence}
            </p>
          </div>
        )}

        {/* CE Passage Document Card */}
        {current.section === 'CE' && current.passage && (
          <div
            className={`rounded-3xl border p-5 md:p-6 shadow-xs space-y-3 ${
              current.docType === 'sms'
                ? 'bg-cobalt-soft/60 border-cobalt/20'
                : current.docType === 'editorial'
                  ? 'bg-gold-soft/45 border-gold/30'
                  : 'bg-card border-border'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-cobalt">
                <DocIcon className="w-4 h-4" />
                <span className="font-fr text-sm text-ink">{current.docTitle || '阅读材料'}</span>
              </div>
              <AudioButton text={current.passage} size="sm" variant="ghost" />
            </div>
            <p className="font-fr text-[16px] md:text-[17px] leading-8 text-ink whitespace-pre-line">
              {current.passage}
            </p>
          </div>
        )}

        {/* Question Prompt */}
        <h2 className="text-lg md:text-xl font-bold text-ink leading-snug">{current.prompt}</h2>

        {/* Options */}
        <div className="space-y-2.5">
          {current.options.map((opt, optIdx) => {
            const isSelected = picked === optIdx;
            const isRight = optIdx === current.correctIndex;
            let cls =
              'bg-card border-border text-ink hover:border-cobalt/50 hover:bg-cobalt-soft/30';
            if (isRevealed) {
              if (isRight) cls = 'bg-sage-soft border-sage text-sage font-semibold';
              else if (isSelected && !isRight)
                cls = 'bg-terracotta-soft border-terracotta text-terracotta';
              else cls = 'bg-card border-border/60 text-ink-muted opacity-65';
            } else if (isSelected) {
              cls = 'bg-cobalt-soft border-cobalt text-cobalt font-semibold';
            }
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelectOption(optIdx)}
                className={`w-full text-left rounded-2xl border-2 px-4 py-3.5 text-[15px] transition-all flex items-start gap-3 cursor-pointer ${cls}`}
              >
                <span className="w-7 h-7 rounded-full border border-current/25 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span className="flex-1 leading-relaxed">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Instant feedback in Practice mode */}
        {isRevealed && (
          <div
            className={`rounded-2xl border p-4 animate-fade-up ${
              picked === current.correctIndex
                ? 'bg-sage-soft border-sage/30'
                : 'bg-terracotta-soft border-terracotta/30'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {picked === current.correctIndex ? (
                <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <div
                  className={`text-sm font-bold ${
                    picked === current.correctIndex ? 'text-sage' : 'text-terracotta'
                  }`}
                >
                  {picked === current.correctIndex
                    ? '回答正确！'
                    : `正确答案：${String.fromCharCode(65 + current.correctIndex)}. ${current.options[current.correctIndex]}`}
                </div>
                <p className="text-sm text-ink mt-1 leading-relaxed">{current.explanationZh}</p>
                <AiExplainCard
                  prompt={current.sentence ? `${current.prompt} ${current.sentence}` : current.prompt}
                  displayFr={current.audioScript || current.passage || current.sentence}
                  userAnswer={picked !== undefined ? current.options[picked] : undefined}
                  correctAnswer={current.options[current.correctIndex]}
                  explanation={current.explanationZh}
                  section={`TCF ${current.section} (${current.level})`}
                  onOpenSettings={onOpenSettings}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Controls */}
      <footer className="fixed bottom-0 inset-x-0 z-20 bg-card/95 backdrop-blur-md border-t border-border px-4 py-3 pb-safe">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => navigateTo(Math.max(0, index - 1))}
            className="px-4 py-3 rounded-xl border border-border text-sm font-medium text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
          >
            上一题
          </button>

          {index < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => navigateTo(index + 1)}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark cursor-pointer"
            >
              <span>下一题</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-sage text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>提交并生成成绩单</span>
            </button>
          )}
        </div>
      </footer>

      {/* Exit confirm modal */}
      {confirmExit && (
        <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-card border border-border p-6 shadow-xl space-y-4 animate-fade-up">
            <h3 className="text-lg font-bold text-ink">确认退出测验？</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              当前已作答 <strong className="text-ink">{answeredCount}</strong> / {questions.length} 题，退出后本次答题进度不会保存。
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium text-ink cursor-pointer"
              >
                继续作答
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setConfirmExit(false);
                  onExit();
                }}
                className="flex-1 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
              >
                确认退出
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit confirm modal */}
      {confirmSubmit && (
        <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-card border border-border p-6 shadow-xl space-y-4 animate-fade-up">
            <h3 className="text-lg font-bold text-ink">确认交卷？</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              已完成 <strong className="text-ink">{answeredCount}</strong> / {questions.length} 题。
              {answeredCount < questions.length &&
                `还有 ${questions.length - answeredCount} 题未作答，未答题目将计为错误并收入错题本。`}
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium text-ink cursor-pointer"
              >
                继续检查
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="flex-1 py-2.5 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark cursor-pointer"
              >
                立即交卷
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
