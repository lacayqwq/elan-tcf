import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { Lesson, LessonCard } from '../../types';
import { useApp } from '../../context/AppContext';
import { AudioButton } from '../common/AudioButton';
import { AiExplainCard } from '../common/AiExplainCard';
import { stopSpeaking } from '../../utils/tts';

interface LessonRunnerProps {
  lesson: Lesson;
  onExit: () => void;
  onCompleteNext?: (lesson: Lesson) => void;
  onOpenSettings: () => void;
}

/** Render lightweight **bold** (including nested `code`), *italic*, and `code` inline formatting safely as React nodes. */
function renderInline(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return tokens.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-bold text-ink">
          {renderInline(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="font-fr px-1.5 py-0.5 rounded bg-surface text-cobalt text-[0.92em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic text-ink">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

const CardContent: React.FC<{ card: LessonCard; showHeader?: boolean }> = ({
  card,
  showHeader = false,
}) => {
  const paragraphs = card.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="rounded-2xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-5">
      {showHeader && (
        <div className="pb-3 border-b border-border/70">
          {card.badge && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt mb-1.5">
              <BookOpen className="w-3 h-3" />
              {card.badge}
            </span>
          )}
          <h3 className="text-lg font-bold text-ink leading-snug">{card.title}</h3>
        </div>
      )}

      {/* Multi-paragraph teacher explanation */}
      <div className="space-y-3 text-[15px] leading-7 text-ink">
        {paragraphs.map((para, i) => (
          <p key={i} className="whitespace-pre-line">
            {renderInline(para)}
          </p>
        ))}
      </div>

      {/* Step-by-step key points */}
      {card.keyPoints && card.keyPoints.length > 0 && (
        <div className="rounded-2xl bg-paper border border-border p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cobalt">
            <ListChecks className="w-4 h-4" />
            <span>核心拆解</span>
          </div>
          <ol className="space-y-2">
            {card.keyPoints.map((pt, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm leading-6 text-ink">
                <span className="w-5 h-5 rounded-full bg-cobalt-soft text-cobalt text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="whitespace-pre-line">{renderInline(pt)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Structured comparison / grammar table */}
      {card.table && (
        <div className="space-y-2">
          {card.table.caption && (
            <div className="text-xs font-bold text-ink-muted flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cobalt" />
              <span>{card.table.caption}</span>
            </div>
          )}
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="bg-surface/90 border-b border-border">
                  {card.table.headers.map((h, i) => (
                    <th
                      key={i}
                      className="px-3 py-2.5 font-bold text-ink whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {card.table.rows.map((row, ri) => (
                  <tr
                    key={ri}
                    className={ri % 2 === 1 ? 'bg-paper/60' : 'bg-card'}
                  >
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`px-3 py-2.5 leading-5 align-top ${
                          ci === 0 ? 'font-semibold text-ink whitespace-nowrap' : 'text-ink-muted'
                        }`}
                      >
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mnemonic / formula box */}
      {card.highlightRule && (
        <div className="rounded-xl bg-terracotta-soft border border-terracotta/25 px-4 py-3.5 text-sm font-medium text-ink whitespace-pre-line leading-6">
          <div className="text-terracotta font-bold text-xs mb-1 flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5" />
            <span>核心公式 / 记忆口诀</span>
          </div>
          {renderInline(card.highlightRule)}
        </div>
      )}

      {/* Common mistake contrasts */}
      {card.contrasts && card.contrasts.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            易错对比（避坑必看）
          </div>
          <div className="space-y-2.5">
            {card.contrasts.map((ct, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-paper border border-border p-3.5 space-y-2 text-xs sm:text-[13px]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-lg bg-terracotta-soft/90 border border-terracotta/25 px-3 py-2 text-terracotta">
                    <span className="font-bold mr-1">❌ 常见错误</span>
                    <span className="font-fr font-semibold break-words">{ct.wrong}</span>
                  </div>
                  <div className="rounded-lg bg-sage-soft/90 border border-sage/25 px-3 py-2 text-sage">
                    <span className="font-bold mr-1">✅ 正确表达</span>
                    <span className="font-fr font-semibold break-words">{ct.right}</span>
                  </div>
                </div>
                <p className="text-ink-muted leading-relaxed">
                  <strong className="text-ink">为什么：</strong>
                  {renderInline(ct.why)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TCF Exam Tip */}
      {card.tcfTip && (
        <div className="rounded-xl bg-gold-soft border border-gold/30 px-4 py-3 text-xs sm:text-[13px] leading-6 text-ink">
          <div className="text-gold font-bold text-xs mb-1 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" />
            <span>TCF 考场怎么考</span>
          </div>
          <p className="whitespace-pre-line">{renderInline(card.tcfTip)}</p>
        </div>
      )}

      {/* Audio-enabled annotated examples */}
      {card.examples.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <div className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            精讲例句（可正常 / 慢速点读）
          </div>
          {card.examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-paper border border-border px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="font-fr text-[17px] font-semibold text-ink leading-snug">
                  {ex.fr}
                </div>
                {ex.ipa && (
                  <div className="text-xs font-mono text-cobalt mt-0.5">{ex.ipa}</div>
                )}
                <div className="text-sm text-ink-muted mt-1">{ex.zh}</div>
                {ex.note && (
                  <div className="text-xs text-terracotta mt-1 leading-relaxed">
                    · {renderInline(ex.note)}
                  </div>
                )}
              </div>
              <AudioButton text={ex.fr} size="sm" showSlow className="shrink-0" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const LessonRunner: React.FC<LessonRunnerProps> = ({
  lesson,
  onExit,
  onOpenSettings,
}) => {
  const { completeLesson, addMistake } = useApp();

  const [phase, setPhase] = useState<'learn' | 'practice' | 'done'>('learn');
  const [cardIndex, setCardIndex] = useState(0);
  const [exIndex, setExIndex] = useState(0);
  const [fullSheetMode, setFullSheetMode] = useState(false);
  const [refDrawerOpen, setRefDrawerOpen] = useState(false);

  // Exercise states
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedGender, setSelectedGender] = useState<'m' | 'f' | null>(null);
  const [builtTokens, setBuiltTokens] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const totalSteps = lesson.cards.length + lesson.exercises.length;
  const currentStep =
    phase === 'learn'
      ? fullSheetMode
        ? lesson.cards.length
        : cardIndex + 1
      : phase === 'practice'
        ? lesson.cards.length + exIndex + 1
        : totalSteps;
  const progressPct = Math.round((currentStep / totalSteps) * 100);

  const currentCard = lesson.cards[cardIndex];
  const currentEx = lesson.exercises[exIndex];

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const resetExerciseState = () => {
    setSelectedOption(null);
    setSelectedGender(null);
    setBuiltTokens([]);
    setChecked(false);
    setIsCorrect(false);
  };

  const handleNextCard = () => {
    stopSpeaking();
    if (fullSheetMode) {
      setFullSheetMode(false);
      setPhase('practice');
      resetExerciseState();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (cardIndex < lesson.cards.length - 1) {
      setCardIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPhase('practice');
      resetExerciseState();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCheck = () => {
    if (checked || !currentEx) return;

    let ok = false;
    let userAnsText = '';
    let correctAnsText = '';

    if (currentEx.type === 'mcq' || currentEx.type === 'audio_mcq') {
      if (selectedOption === null || !currentEx.options || currentEx.correctIndex === undefined) return;
      ok = selectedOption === currentEx.correctIndex;
      userAnsText = currentEx.options[selectedOption];
      correctAnsText = currentEx.options[currentEx.correctIndex];
    } else if (currentEx.type === 'gender_pick') {
      if (!selectedGender || !currentEx.genderAnswer) return;
      ok = selectedGender === currentEx.genderAnswer;
      userAnsText = selectedGender === 'm' ? '阳性 (le / un)' : '阴性 (la / une)';
      correctAnsText = currentEx.genderAnswer === 'm' ? '阳性 (le / un)' : '阴性 (la / une)';
    } else if (currentEx.type === 'sentence_build') {
      if (!currentEx.tokens || !currentEx.correctOrder) return;
      if (builtTokens.length !== currentEx.tokens.length) return;
      const attempt = builtTokens.map((idx) => currentEx.tokens![idx]);
      ok = attempt.join(' ') === currentEx.correctOrder.join(' ');
      userAnsText = attempt.join(' ');
      correctAnsText = currentEx.correctOrder.join(' ');
    }

    setIsCorrect(ok);
    setChecked(true);
    if (ok) {
      setCorrectCount((c) => c + 1);
    } else {
      addMistake({
        source: 'lesson',
        level: lesson.level,
        prompt: `[${lesson.id}] ${currentEx.prompt}`,
        displayFr: currentEx.displayFr || currentEx.audioText,
        userAnswer: userAnsText,
        correctAnswer: correctAnsText,
        explanation: currentEx.explanation,
        referenceId: lesson.id,
        exerciseId: currentEx.id,
      });
    }
  };

  const handleNextExercise = () => {
    stopSpeaking();
    if (exIndex < lesson.exercises.length - 1) {
      setExIndex((i) => i + 1);
      resetExerciseState();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const accuracy = Math.round((correctCount / lesson.exercises.length) * 100);
      completeLesson(lesson.id, accuracy, lesson.xpReward);
      setPhase('done');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const canCheck =
    currentEx &&
    ((currentEx.type === 'mcq' || currentEx.type === 'audio_mcq')
      ? selectedOption !== null
      : currentEx.type === 'gender_pick'
        ? selectedGender !== null
        : builtTokens.length === (currentEx.tokens?.length || 0));

  const correctAnswerLabel =
    currentEx?.type === 'mcq' || currentEx?.type === 'audio_mcq'
      ? currentEx.options?.[currentEx.correctIndex ?? 0] || ''
      : currentEx?.type === 'gender_pick'
        ? currentEx.genderAnswer === 'm'
          ? '阳性 (le / un)'
          : '阴性 (la / une)'
        : currentEx?.correctOrder?.join(' ') || '';

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      {/* Top progress header */}
      <header className="sticky top-0 z-20 bg-paper/95 backdrop-blur-md border-b border-border px-4 py-3 pt-safe">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
            className="p-2 -ml-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
            aria-label="返回"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted mb-1">
              <span className="truncate">
                {lesson.level} · {lesson.id}{' '}
                {phase === 'learn'
                  ? fullSheetMode
                    ? '· 全课讲义'
                    : '· 精讲卡片'
                  : phase === 'practice'
                    ? '· 互动练习'
                    : '· 完成'}
              </span>
              <span className="shrink-0 ml-2">
                {currentStep}/{totalSteps}
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface overflow-hidden">
              <div
                className="h-full rounded-full bg-cobalt transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {phase === 'learn' && (
            <button
              type="button"
              onClick={() => {
                setFullSheetMode((m) => !m);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                fullSheetMode
                  ? 'bg-cobalt text-white border-cobalt'
                  : 'bg-card text-ink-muted hover:text-ink border-border'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{fullSheetMode ? '逐卡模式' : '全课讲义'}</span>
              <span className="sm:hidden">{fullSheetMode ? '逐卡' : '讲义'}</span>
            </button>
          )}

          {phase === 'practice' && (
            <button
              type="button"
              onClick={() => setRefDrawerOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-cobalt-soft text-cobalt px-3 py-1.5 text-xs font-semibold border border-cobalt/20 hover:bg-cobalt hover:text-white transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">查看本课知识点</span>
              <span className="sm:hidden">知识点</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 pb-28">
        {phase === 'learn' && (
          <div className="space-y-5">
            {/* Clickable Card Navigator Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {lesson.cards.map((c, idx) => {
                const active = !fullSheetMode && idx === cardIndex;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setFullSheetMode(false);
                      setCardIndex(idx);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-cobalt text-white border-cobalt'
                        : 'bg-card text-ink-muted border-border hover:text-ink hover:border-cobalt/40'
                    }`}
                  >
                    卡片 {idx + 1}
                    {c.badge ? ` · ${c.badge}` : ''}
                  </button>
                );
              })}
            </div>

            {fullSheetMode ? (
              <div className="animate-fade-up space-y-5">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-cobalt">
                    {lesson.level} · {lesson.id} 全课讲义
                  </span>
                  <h1 className="text-2xl font-bold text-ink leading-snug">{lesson.title}</h1>
                  <p className="text-sm text-ink-muted">{lesson.subtitle}</p>
                </div>

                {lesson.objectives && lesson.objectives.length > 0 && (
                  <div className="rounded-2xl bg-cobalt-soft/75 border border-cobalt/20 p-4 space-y-2">
                    <div className="text-xs font-bold text-cobalt flex items-center gap-1.5">
                      <Target className="w-4 h-4" />
                      <span>本课学完你将掌握</span>
                    </div>
                    <ul className="space-y-1.5 text-sm text-ink">
                      {lesson.objectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-cobalt shrink-0 mt-0.5" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {lesson.cards.map((card) => (
                  <CardContent key={card.id} card={card} showHeader />
                ))}

                {lesson.summaryTakeaways && lesson.summaryTakeaways.length > 0 && (
                  <div className="rounded-2xl bg-sage-soft border border-sage/30 p-4 space-y-2">
                    <div className="text-xs font-bold text-sage flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>本课核心总结</span>
                    </div>
                    <ul className="space-y-1.5 text-sm text-ink">
                      {lesson.summaryTakeaways.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-sage font-bold">·</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              currentCard && (
                <div className="animate-fade-up space-y-5" key={currentCard.id}>
                  <div>
                    {currentCard.badge && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-cobalt-soft text-cobalt mb-2">
                        <BookOpen className="w-3.5 h-3.5" />
                        {currentCard.badge}
                      </span>
                    )}
                    <h1 className="text-2xl font-bold text-ink leading-snug">
                      {currentCard.title}
                    </h1>
                  </div>

                  {/* Lesson Objectives on Card 1 */}
                  {cardIndex === 0 && lesson.objectives && lesson.objectives.length > 0 && (
                    <div className="rounded-2xl bg-cobalt-soft/75 border border-cobalt/20 p-4 space-y-2">
                      <div className="text-xs font-bold text-cobalt flex items-center gap-1.5">
                        <Target className="w-4 h-4" />
                        <span>本课学习目标 · {lesson.title}</span>
                      </div>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-ink">
                        {lesson.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-cobalt shrink-0 mt-0.5" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <CardContent card={currentCard} />
                </div>
              )
            )}
          </div>
        )}

        {phase === 'practice' && currentEx && (
          <div className="animate-fade-up space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface text-ink-muted">
                练习 {exIndex + 1} / {lesson.exercises.length}
              </span>
              <span className="text-xs font-medium text-cobalt">
                {currentEx.type === 'audio_mcq'
                  ? '听力辨音'
                  : currentEx.type === 'sentence_build'
                    ? '词块拼句'
                    : currentEx.type === 'gender_pick'
                      ? '阴阳性判断'
                      : '理解选择'}
              </span>
            </div>

            <h2 className="text-xl font-bold text-ink leading-snug">{currentEx.prompt}</h2>

            {/* Visual French prompt or Audio player */}
            {currentEx.type === 'audio_mcq' && currentEx.audioText && (
              <div className="rounded-2xl bg-card border border-border p-5 flex flex-col items-center justify-center gap-3 shadow-xs">
                <p className="text-xs text-ink-muted">先听音频再作答（支持慢速）</p>
                <AudioButton
                  text={currentEx.audioText}
                  label="播放法语音频"
                  variant="primary"
                  size="lg"
                  showSlow
                />
              </div>
            )}

            {currentEx.displayFr && currentEx.type !== 'gender_pick' && (
              <div className="rounded-2xl bg-card border border-border px-5 py-4 flex items-center justify-between gap-3">
                <span className="font-fr text-xl font-bold text-ink">{currentEx.displayFr}</span>
                {!currentEx.displayFr.includes('____') && (
                  <AudioButton text={currentEx.displayFr} size="sm" />
                )}
              </div>
            )}

            {/* MCQ / Audio MCQ options */}
            {(currentEx.type === 'mcq' || currentEx.type === 'audio_mcq') && currentEx.options && (
              <div className="space-y-2.5">
                {currentEx.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isRightOpt = idx === currentEx.correctIndex;
                  let style =
                    'bg-card border-border text-ink hover:border-cobalt/50 hover:bg-cobalt-soft/40';
                  if (checked) {
                    if (isRightOpt) style = 'bg-sage-soft border-sage text-sage font-semibold';
                    else if (isPicked && !isRightOpt)
                      style = 'bg-terracotta-soft border-terracotta text-terracotta';
                    else style = 'bg-card border-border/60 text-ink-muted opacity-65';
                  } else if (isPicked) {
                    style = 'bg-cobalt-soft border-cobalt text-cobalt font-semibold';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={checked}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left rounded-2xl border-2 px-4 py-3.5 text-[15px] transition-all flex items-center gap-3 cursor-pointer disabled:cursor-default ${style}`}
                    >
                      <span className="w-7 h-7 rounded-full border border-current/25 flex items-center justify-center text-xs font-bold shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Gender Pick */}
            {currentEx.type === 'gender_pick' && (
              <div className="space-y-5">
                <div className="rounded-2xl bg-card border border-border p-7 text-center shadow-xs">
                  <div className="font-fr text-4xl font-bold text-ink">{currentEx.displayFr}</div>
                  {currentEx.nounMeaning && (
                    <div className="text-sm text-ink-muted mt-2">{currentEx.nounMeaning}</div>
                  )}
                  <div className="mt-4 flex justify-center">
                    <AudioButton text={currentEx.displayFr || ''} size="sm" showSlow />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    disabled={checked}
                    onClick={() => setSelectedGender('m')}
                    className={`rounded-2xl border-2 py-5 px-4 text-center transition-all cursor-pointer ${
                      checked
                        ? currentEx.genderAnswer === 'm'
                          ? 'bg-sage-soft border-sage text-sage'
                          : selectedGender === 'm'
                            ? 'bg-terracotta-soft border-terracotta text-terracotta'
                            : 'bg-card border-border text-ink-muted opacity-60'
                        : selectedGender === 'm'
                          ? 'bg-cobalt-soft border-cobalt text-cobalt'
                          : 'bg-card border-border hover:border-cobalt/40 text-ink'
                    }`}
                  >
                    <div className="font-fr text-2xl font-bold">le / un</div>
                    <div className="text-xs font-medium mt-1">阳性 (masculin)</div>
                  </button>
                  <button
                    type="button"
                    disabled={checked}
                    onClick={() => setSelectedGender('f')}
                    className={`rounded-2xl border-2 py-5 px-4 text-center transition-all cursor-pointer ${
                      checked
                        ? currentEx.genderAnswer === 'f'
                          ? 'bg-sage-soft border-sage text-sage'
                          : selectedGender === 'f'
                            ? 'bg-terracotta-soft border-terracotta text-terracotta'
                            : 'bg-card border-border text-ink-muted opacity-60'
                        : selectedGender === 'f'
                          ? 'bg-terracotta-soft border-terracotta text-terracotta'
                          : 'bg-card border-border hover:border-terracotta/40 text-ink'
                    }`}
                  >
                    <div className="font-fr text-2xl font-bold">la / une</div>
                    <div className="text-xs font-medium mt-1">阴性 (féminin)</div>
                  </button>
                </div>
              </div>
            )}

            {/* Sentence Build */}
            {currentEx.type === 'sentence_build' && currentEx.tokens && (
              <div className="space-y-4">
                <div className="min-h-[82px] rounded-2xl bg-card border-2 border-dashed border-border p-3.5 flex flex-wrap gap-2 items-center">
                  {builtTokens.length === 0 ? (
                    <span className="text-sm text-ink-muted">点击下方法语词块拼成完整句子…</span>
                  ) : (
                    builtTokens.map((tokIdx, pos) => (
                      <button
                        key={pos}
                        type="button"
                        disabled={checked}
                        onClick={() =>
                          setBuiltTokens((prev) => prev.filter((_, i) => i !== pos))
                        }
                        className="font-fr px-3.5 py-2 rounded-xl bg-cobalt text-white text-base font-medium shadow-xs hover:bg-cobalt-dark cursor-pointer disabled:cursor-default"
                      >
                        {currentEx.tokens![tokIdx]}
                      </button>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {currentEx.tokens.map((tok, idx) => {
                    const used = builtTokens.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={used || checked}
                        onClick={() => setBuiltTokens((prev) => [...prev, idx])}
                        className={`font-fr px-4 py-2.5 rounded-xl border-2 text-base font-medium transition-all cursor-pointer ${
                          used
                            ? 'bg-surface border-border text-ink-muted/35 cursor-default'
                            : 'bg-card border-border text-ink hover:border-cobalt/50 hover:bg-cobalt-soft'
                        }`}
                      >
                        {tok}
                      </button>
                    );
                  })}
                </div>
                {builtTokens.length > 0 && !checked && (
                  <button
                    type="button"
                    onClick={() => setBuiltTokens([])}
                    className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    重新拼接
                  </button>
                )}
              </div>
            )}

            {/* Explanation feedback */}
            {checked && (
              <div
                className={`rounded-2xl border p-4 animate-fade-up ${
                  isCorrect
                    ? 'bg-sage-soft border-sage/30'
                    : 'bg-terracotta-soft border-terracotta/30'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div
                      className={`text-sm font-bold ${
                        isCorrect ? 'text-sage' : 'text-terracotta'
                      }`}
                    >
                      {isCorrect ? '回答正确！' : `差一点，正确答案：${correctAnswerLabel}`}
                    </div>
                    <p className="text-sm text-ink mt-1 leading-relaxed">
                      {currentEx.explanation}
                    </p>
                    {!isCorrect && (
                      <p className="text-[11px] text-ink-muted mt-1.5">
                        已自动收录至「模考 → 错题本」，方便随时重练。
                      </p>
                    )}
                    <AiExplainCard
                      prompt={currentEx.prompt}
                      displayFr={currentEx.displayFr || currentEx.audioText}
                      correctAnswer={correctAnswerLabel}
                      explanation={currentEx.explanation}
                      section={`课程 ${lesson.id}`}
                      onOpenSettings={onOpenSettings}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {phase === 'done' && (
          <div className="animate-fade-up py-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-gold-soft text-gold mx-auto flex items-center justify-center shadow-sm">
                <Award className="w-10 h-10" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-ink">本课完成！Bravo !</h1>
                <p className="text-sm text-ink-muted mt-1">
                  {lesson.id} · {lesson.title}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
              <div className="rounded-2xl bg-card border border-border p-4 text-center">
                <div className="text-xs text-ink-muted">练习正确率</div>
                <div className="text-2xl font-bold text-sage mt-1">
                  {Math.round((correctCount / lesson.exercises.length) * 100)}%
                </div>
              </div>
              <div className="rounded-2xl bg-card border border-border p-4 text-center">
                <div className="text-xs text-ink-muted">获得经验</div>
                <div className="text-2xl font-bold text-cobalt mt-1 inline-flex items-center justify-center gap-1">
                  <Sparkles className="w-5 h-5" />+{lesson.xpReward}
                </div>
              </div>
            </div>

            {lesson.summaryTakeaways && lesson.summaryTakeaways.length > 0 && (
              <div className="rounded-2xl bg-card border border-border p-5 max-w-xl mx-auto space-y-2.5 shadow-xs">
                <div className="text-xs font-bold uppercase tracking-wider text-cobalt flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4" />
                  <span>本课必背要点回顾</span>
                </div>
                <ul className="space-y-2 text-sm text-ink leading-relaxed">
                  {lesson.summaryTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sage shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setPhase('learn');
                  setFullSheetMode(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-surface text-ink border border-border px-5 py-3 text-sm font-semibold hover:bg-cobalt-soft hover:text-cobalt cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                回顾全课讲义
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cobalt text-white px-8 py-3 text-sm font-semibold hover:bg-cobalt-dark shadow-sm cursor-pointer"
              >
                返回学习路线
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Action Bar */}
      {phase !== 'done' && (
        <footer className="fixed bottom-0 inset-x-0 z-20 bg-card/95 backdrop-blur-md border-t border-border px-4 py-3 pb-safe">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            {phase === 'learn' ? (
              <>
                {!fullSheetMode && (
                  <button
                    type="button"
                    disabled={cardIndex === 0}
                    onClick={() => {
                      stopSpeaking();
                      setCardIndex((i) => Math.max(0, i - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-4 py-3 rounded-xl border border-border text-sm font-medium text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
                  >
                    上一张
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNextCard}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark shadow-sm cursor-pointer"
                >
                  <span>
                    {fullSheetMode || cardIndex >= lesson.cards.length - 1
                      ? '开始随堂练习'
                      : '下一张精讲卡'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : !checked ? (
              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheck}
                className="w-full py-3.5 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark disabled:opacity-40 disabled:cursor-not-allowed shadow-sm cursor-pointer"
              >
                检查答案
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextExercise}
                className={`w-full py-3.5 rounded-xl text-white text-sm font-semibold shadow-sm cursor-pointer flex items-center justify-center gap-2 ${
                  isCorrect ? 'bg-sage hover:opacity-95' : 'bg-cobalt hover:bg-cobalt-dark'
                }`}
              >
                <span>{exIndex < lesson.exercises.length - 1 ? '下一题' : '完成本课'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </footer>
      )}

      {/* In-Practice Reference Drawer */}
      {refDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-end md:items-center justify-center p-0 md:p-5">
          <div className="w-full md:max-w-3xl h-[88vh] md:h-[82vh] bg-paper rounded-t-3xl md:rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-fade-up">
            <div className="px-5 py-4 bg-card border-b border-border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-cobalt">
                  随堂讲义 · 做题进度已保留
                </span>
                <h2 className="text-base font-bold text-ink truncate">
                  {lesson.id} {lesson.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setRefDrawerOpen(false);
                }}
                className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
                aria-label="关闭讲义"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
              {lesson.cards.map((card) => (
                <CardContent key={card.id} card={card} showHeader />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
