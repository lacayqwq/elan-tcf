import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Lesson } from '../../types';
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

export const LessonRunner: React.FC<LessonRunnerProps> = ({
  lesson,
  onExit,
  onOpenSettings,
}) => {
  const { completeLesson, addMistake } = useApp();

  const [phase, setPhase] = useState<'learn' | 'practice' | 'done'>('learn');
  const [cardIndex, setCardIndex] = useState(0);
  const [exIndex, setExIndex] = useState(0);

  // Exercise states
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedGender, setSelectedGender] = useState<'m' | 'f' | null>(null);
  const [builtTokens, setBuiltTokens] = useState<number[]>([]); // indices into exercise.tokens
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const totalSteps = lesson.cards.length + lesson.exercises.length;
  const currentStep =
    phase === 'learn'
      ? cardIndex + 1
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
    if (cardIndex < lesson.cards.length - 1) {
      setCardIndex((i) => i + 1);
    } else {
      setPhase('practice');
      resetExerciseState();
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
    } else {
      const accuracy = Math.round((correctCount / lesson.exercises.length) * 100);
      completeLesson(lesson.id, accuracy, lesson.xpReward);
      setPhase('done');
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
        <div className="max-w-2xl mx-auto flex items-center gap-3">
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
          <div className="flex-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted mb-1">
              <span>
                {lesson.level} · {lesson.id} {phase === 'learn' ? '· 知识卡片' : phase === 'practice' ? '· 互动练习' : '· 完成'}
              </span>
              <span>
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
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 pb-28">
        {phase === 'learn' && currentCard && (
          <div className="animate-fade-up space-y-5">
            <div>
              {currentCard.badge && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-cobalt-soft text-cobalt mb-2">
                  <BookOpen className="w-3.5 h-3.5" />
                  {currentCard.badge}
                </span>
              )}
              <h1 className="text-2xl font-bold text-ink leading-snug">{currentCard.title}</h1>
            </div>

            <div className="rounded-2xl bg-card border border-border p-5 shadow-xs space-y-4">
              <p className="text-[15px] leading-7 text-ink whitespace-pre-line">{currentCard.body}</p>

              {currentCard.highlightRule && (
                <div className="rounded-xl bg-terracotta-soft border border-terracotta/20 px-4 py-3 text-sm font-medium text-ink whitespace-pre-line leading-relaxed">
                  <span className="text-terracotta font-bold mr-1">记忆口诀：</span>
                  {currentCard.highlightRule}
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  点击朗读例句
                </div>
                {currentCard.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-paper border border-border px-4 py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-fr text-lg font-semibold text-ink">{ex.fr}</div>
                      {ex.ipa && (
                        <div className="text-xs font-mono text-cobalt mt-0.5">{ex.ipa}</div>
                      )}
                      <div className="text-sm text-ink-muted mt-1">{ex.zh}</div>
                      {ex.note && (
                        <div className="text-xs text-terracotta mt-1">· {ex.note}</div>
                      )}
                    </div>
                    <AudioButton text={ex.fr} size="sm" showSlow={ex.fr.split(' ').length > 2} />
                  </div>
                ))}
              </div>
            </div>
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
          <div className="animate-fade-up py-10 text-center space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-gold-soft text-gold mx-auto flex items-center justify-center shadow-sm">
              <Award className="w-10 h-10" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-ink">本课完成！Bravo !</h1>
              <p className="text-sm text-ink-muted mt-1.5">
                {lesson.id} · {lesson.title}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
              <div className="rounded-2xl bg-card border border-border p-4">
                <div className="text-xs text-ink-muted">练习正确率</div>
                <div className="text-2xl font-bold text-sage mt-1">
                  {Math.round((correctCount / lesson.exercises.length) * 100)}%
                </div>
              </div>
              <div className="rounded-2xl bg-card border border-border p-4">
                <div className="text-xs text-ink-muted">获得经验</div>
                <div className="text-2xl font-bold text-cobalt mt-1 inline-flex items-center gap-1">
                  <Sparkles className="w-5 h-5" />+{lesson.xpReward}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-cobalt text-white px-8 py-3.5 text-sm font-semibold hover:bg-cobalt-dark shadow-sm cursor-pointer"
            >
              返回学习路线
            </button>
          </div>
        )}
      </main>

      {/* Bottom Action Bar */}
      {phase !== 'done' && (
        <footer className="fixed bottom-0 inset-x-0 z-20 bg-card/95 backdrop-blur-md border-t border-border px-4 py-3 pb-safe">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            {phase === 'learn' ? (
              <>
                <button
                  type="button"
                  disabled={cardIndex === 0}
                  onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
                  className="px-4 py-3 rounded-xl border border-border text-sm font-medium text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
                >
                  上一张
                </button>
                <button
                  type="button"
                  onClick={handleNextCard}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark shadow-sm cursor-pointer"
                >
                  <span>
                    {cardIndex < lesson.cards.length - 1 ? '下一张知识卡' : '开始随堂练习'}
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
    </div>
  );
};
