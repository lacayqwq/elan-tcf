import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { LessonExercise, MistakeItem, TcfQuestion, TcfSection } from '../../types';
import { ALL_TCF_QUESTIONS } from '../../data/banks';
import { CURRICULUM } from '../../data/curriculum';
import { useApp } from '../../context/AppContext';
import { AudioButton } from '../common/AudioButton';
import { AiExplainCard } from '../common/AiExplainCard';
import { stopSpeaking } from '../../utils/tts';

interface MistakeBookProps {
  onBack: () => void;
  onOpenSettings: () => void;
}

type ResolvedRetry =
  | { kind: 'tcf'; question: TcfQuestion }
  | { kind: 'lesson'; exercise: LessonExercise }
  | { kind: 'recall' };

function resolveMistakeSource(m: MistakeItem): ResolvedRetry {
  if (m.source === 'exam' && m.referenceId) {
    const q = ALL_TCF_QUESTIONS.find((x) => x.id === m.referenceId);
    if (q) return { kind: 'tcf', question: q };
  }
  if (m.source === 'lesson' && m.referenceId) {
    const lesson = CURRICULUM.find((l) => l.id === m.referenceId);
    if (lesson) {
      const ex = m.exerciseId
        ? lesson.exercises.find((e) => e.id === m.exerciseId)
        : lesson.exercises.find((e) => m.prompt.includes(e.prompt));
      if (ex && (ex.type === 'mcq' || ex.type === 'audio_mcq' || ex.type === 'gender_pick')) {
        return { kind: 'lesson', exercise: ex };
      }
    }
  }
  return { kind: 'recall' };
}

export const MistakeBook: React.FC<MistakeBookProps> = ({ onBack, onOpenSettings }) => {
  const { state, resolveMistake, incrementMistakeRetry, removeMistake } = useApp();
  const [filter, setFilter] = useState<'unresolved' | 'all'>('unresolved');
  const [secFilter, setSecFilter] = useState<'ALL' | 'lesson' | TcfSection>('ALL');

  // Retry session state
  const [retryQueue, setRetryQueue] = useState<MistakeItem[] | null>(null);
  const [retryIdx, setRetryIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [pickedGender, setPickedGender] = useState<'m' | 'f' | null>(null);
  const [recallShown, setRecallShown] = useState(false);
  const [retryChecked, setRetryChecked] = useState(false);
  const [retryCorrect, setRetryCorrect] = useState(false);
  const [retrySolvedCount, setRetrySolvedCount] = useState(0);
  const [retryDone, setRetryDone] = useState(false);

  const unresolvedItems = useMemo(
    () => state.mistakes.filter((m) => !m.resolved),
    [state.mistakes]
  );

  const items = useMemo(() => {
    return state.mistakes.filter((m) => {
      if (filter === 'unresolved' && m.resolved) return false;
      if (secFilter === 'lesson') return m.source === 'lesson';
      if (secFilter !== 'ALL') return m.section === secFilter;
      return true;
    });
  }, [state.mistakes, filter, secFilter]);

  const startRetry = (pool: MistakeItem[]) => {
    if (pool.length === 0) return;
    stopSpeaking();
    setRetryQueue(pool);
    setRetryIdx(0);
    setPickedOpt(null);
    setPickedGender(null);
    setRecallShown(false);
    setRetryChecked(false);
    setRetryCorrect(false);
    setRetrySolvedCount(0);
    setRetryDone(false);
  };

  const exitRetry = () => {
    stopSpeaking();
    setRetryQueue(null);
    setRetryDone(false);
  };

  const advanceRetry = () => {
    if (!retryQueue) return;
    stopSpeaking();
    if (retryIdx < retryQueue.length - 1) {
      setRetryIdx((i) => i + 1);
      setPickedOpt(null);
      setPickedGender(null);
      setRecallShown(false);
      setRetryChecked(false);
      setRetryCorrect(false);
    } else {
      setRetryDone(true);
    }
  };

  // ================= Interactive Retry Mode =================
  if (retryQueue) {
    if (retryDone) {
      return (
        <div className="py-10 text-center space-y-5 animate-fade-up">
          <div className="w-16 h-16 rounded-3xl bg-sage-soft text-sage mx-auto flex items-center justify-center">
            <Award className="w-9 h-9" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-ink">错题重练完成！</h2>
            <p className="text-sm text-ink-muted mt-1">
              本轮共重练 <strong>{retryQueue.length}</strong> 题，攻克{' '}
              <strong className="text-sage">{retrySolvedCount}</strong> 题并自动标为已掌握。
            </p>
          </div>
          <button
            type="button"
            onClick={exitRetry}
            className="inline-flex items-center gap-2 rounded-2xl bg-cobalt text-white px-7 py-3 text-sm font-semibold hover:bg-cobalt-dark cursor-pointer"
          >
            返回错题本
          </button>
        </div>
      );
    }

    const current = retryQueue[retryIdx];
    const resolved = resolveMistakeSource(current);

    const handleSubmitTcfOrLesson = (ok: boolean) => {
      if (retryChecked) return;
      setRetryChecked(true);
      setRetryCorrect(ok);
      incrementMistakeRetry(current.id, ok);
      if (ok) setRetrySolvedCount((c) => c + 1);
    };

    return (
      <div className="space-y-5 animate-fade-up" key={current.id}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={exitRetry}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            退出重练
          </button>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-cobalt-soft text-cobalt">
            重练 {retryIdx + 1} / {retryQueue.length}
          </span>
        </div>

        <div className="h-2 rounded-full bg-surface overflow-hidden">
          <div
            className="h-full rounded-full bg-cobalt transition-all"
            style={{ width: `${Math.round(((retryIdx + 1) / retryQueue.length) * 100)}%` }}
          />
        </div>

        <div className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface text-ink-muted">
              {current.section ? `TCF ${current.section}` : '阶梯课'} · {current.level}
            </span>
            {(current.retryCount || 0) > 0 && (
              <span className="text-[11px] text-ink-muted">已重练 {current.retryCount} 次</span>
            )}
          </div>

          {resolved.kind === 'tcf' && (
            <>
              {resolved.question.section === 'CO' && resolved.question.audioScript && (
                <div className="rounded-2xl bg-paper border border-border p-4 text-center space-y-2.5">
                  <AudioButton
                    text={resolved.question.audioScript}
                    label="播放听力音频"
                    variant="primary"
                    showSlow
                  />
                  {retryChecked && (
                    <p className="font-fr text-sm text-ink pt-2 border-t border-border/60">
                      {resolved.question.audioScript}
                    </p>
                  )}
                </div>
              )}
              {resolved.question.section === 'MSL' && resolved.question.sentence && (
                <div className="rounded-2xl bg-paper border border-border p-4 font-fr text-xl font-bold text-ink">
                  {resolved.question.sentence}
                </div>
              )}
              {resolved.question.section === 'CE' && resolved.question.passage && (
                <div className="rounded-2xl bg-paper border border-border p-4 font-fr text-[15px] leading-7 text-ink">
                  {resolved.question.passage}
                </div>
              )}
              <h3 className="text-lg font-bold text-ink">{resolved.question.prompt}</h3>
              <div className="space-y-2">
                {resolved.question.options.map((opt, idx) => {
                  const isRight = idx === resolved.question.correctIndex;
                  const isPicked = pickedOpt === idx;
                  let cls = 'bg-paper border-border text-ink hover:border-cobalt/50';
                  if (retryChecked) {
                    if (isRight) cls = 'bg-sage-soft border-sage text-sage font-semibold';
                    else if (isPicked) cls = 'bg-terracotta-soft border-terracotta text-terracotta';
                    else cls = 'bg-paper border-border/60 text-ink-muted opacity-60';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={retryChecked}
                      onClick={() => {
                        setPickedOpt(idx);
                        handleSubmitTcfOrLesson(isRight);
                      }}
                      className={`w-full text-left rounded-2xl border-2 px-4 py-3 text-sm transition-all flex items-center gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="w-6 h-6 rounded-full border border-current/25 flex items-center justify-center text-xs font-bold shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {resolved.kind === 'lesson' && (
            <>
              <h3 className="text-lg font-bold text-ink">{resolved.exercise.prompt}</h3>
              {resolved.exercise.type === 'audio_mcq' && resolved.exercise.audioText && (
                <div className="rounded-2xl bg-paper border border-border p-4 text-center">
                  <AudioButton text={resolved.exercise.audioText} label="播放音频" variant="primary" showSlow />
                </div>
              )}
              {resolved.exercise.displayFr && resolved.exercise.type !== 'gender_pick' && (
                <div className="rounded-2xl bg-paper border border-border p-4 font-fr text-xl font-bold text-ink">
                  {resolved.exercise.displayFr}
                </div>
              )}
              {resolved.exercise.type === 'gender_pick' ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-paper border border-border p-5 text-center">
                    <div className="font-fr text-3xl font-bold text-ink">
                      {resolved.exercise.displayFr}
                    </div>
                    {resolved.exercise.nounMeaning && (
                      <div className="text-xs text-ink-muted mt-1">{resolved.exercise.nounMeaning}</div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(['m', 'f'] as const).map((g) => {
                      const isRight = g === resolved.exercise.genderAnswer;
                      const isPicked = pickedGender === g;
                      let cls = 'bg-paper border-border text-ink hover:border-cobalt/50';
                      if (retryChecked) {
                        if (isRight) cls = 'bg-sage-soft border-sage text-sage';
                        else if (isPicked) cls = 'bg-terracotta-soft border-terracotta text-terracotta';
                        else cls = 'bg-paper border-border/60 opacity-60';
                      }
                      return (
                        <button
                          key={g}
                          type="button"
                          disabled={retryChecked}
                          onClick={() => {
                            setPickedGender(g);
                            handleSubmitTcfOrLesson(isRight);
                          }}
                          className={`rounded-2xl border-2 py-4 font-bold cursor-pointer ${cls}`}
                        >
                          <div className="font-fr text-xl">{g === 'm' ? 'le / un' : 'la / une'}</div>
                          <div className="text-xs mt-0.5">{g === 'm' ? '阳性' : '阴性'}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {(resolved.exercise.options || []).map((opt, idx) => {
                    const isRight = idx === resolved.exercise.correctIndex;
                    const isPicked = pickedOpt === idx;
                    let cls = 'bg-paper border-border text-ink hover:border-cobalt/50';
                    if (retryChecked) {
                      if (isRight) cls = 'bg-sage-soft border-sage text-sage font-semibold';
                      else if (isPicked) cls = 'bg-terracotta-soft border-terracotta text-terracotta';
                      else cls = 'bg-paper border-border/60 text-ink-muted opacity-60';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={retryChecked}
                        onClick={() => {
                          setPickedOpt(idx);
                          handleSubmitTcfOrLesson(isRight);
                        }}
                        className={`w-full text-left rounded-2xl border-2 px-4 py-3 text-sm transition-all flex items-center gap-3 cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span className="w-6 h-6 rounded-full border border-current/25 flex items-center justify-center text-xs font-bold shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {resolved.kind === 'recall' && (
            <div className="space-y-4">
              {current.displayFr && (
                <div className="rounded-2xl bg-paper border border-border p-4 font-fr text-lg text-ink flex items-center justify-between gap-2">
                  <span>{current.displayFr}</span>
                  <AudioButton text={current.displayFr} size="sm" variant="ghost" />
                </div>
              )}
              <h3 className="text-base font-bold text-ink">{current.prompt}</h3>
              {!recallShown ? (
                <button
                  type="button"
                  onClick={() => setRecallShown(true)}
                  className="w-full py-3.5 rounded-2xl bg-cobalt-soft text-cobalt text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  先回忆答案，再点击揭晓
                </button>
              ) : (
                <div className="space-y-3 animate-fade-up">
                  <div className="rounded-2xl bg-sage-soft border border-sage/30 p-4 text-sm">
                    <div className="font-bold text-sage">正确答案：{current.correctAnswer}</div>
                    <p className="text-ink mt-1 text-xs leading-relaxed">{current.explanation}</p>
                  </div>
                  {!retryChecked && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSubmitTcfOrLesson(false)}
                        className="py-3 rounded-xl bg-terracotta-soft text-terracotta border border-terracotta/30 text-sm font-semibold cursor-pointer"
                      >
                        还没稳，留着再练
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitTcfOrLesson(true)}
                        className="py-3 rounded-xl bg-sage text-white text-sm font-semibold cursor-pointer"
                      >
                        已攻克！(+5 XP)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {retryChecked && (
            <div className="space-y-3 animate-fade-up pt-1">
              <div
                className={`rounded-2xl border p-4 flex items-start gap-2.5 ${
                  retryCorrect
                    ? 'bg-sage-soft border-sage/30'
                    : 'bg-terracotta-soft border-terracotta/30'
                }`}
              >
                {retryCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                )}
                <div className="flex-1 text-xs leading-relaxed text-ink">
                  <div className={`text-sm font-bold ${retryCorrect ? 'text-sage' : 'text-terracotta'}`}>
                    {retryCorrect
                      ? '攻克成功！已标为已掌握 (+5 XP)'
                      : `仍需巩固 · 正确答案：${current.correctAnswer}`}
                  </div>
                  <p className="mt-1">{current.explanation}</p>
                  <AiExplainCard
                    prompt={current.prompt}
                    displayFr={current.displayFr}
                    userAnswer={current.userAnswer}
                    correctAnswer={current.correctAnswer}
                    explanation={current.explanation}
                    section={current.section ? `TCF ${current.section}` : '课程练习'}
                    onOpenSettings={onOpenSettings}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={advanceRetry}
                className="w-full py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{retryIdx < retryQueue.length - 1 ? '下一道错题' : '查看本轮结果'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= Normal List View =================
  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          返回模考中心
        </button>

        <div className="inline-flex rounded-xl bg-surface p-1 border border-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => setFilter('unresolved')}
            className={`px-3 py-1 rounded-lg cursor-pointer ${
              filter === 'unresolved' ? 'bg-card text-terracotta shadow-xs' : 'text-ink-muted'
            }`}
          >
            待巩固 ({unresolvedItems.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg cursor-pointer ${
              filter === 'all' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
            }`}
          >
            全部 ({state.mistakes.length})
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">错题本</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            答对后自动移出待巩固并奖励 +5 XP，支持 AI 导师深挖解析。
          </p>
        </div>
        {items.filter((m) => !m.resolved).length > 0 && (
          <button
            type="button"
            onClick={() => startRetry(items.filter((m) => !m.resolved))}
            className="inline-flex items-center gap-2 rounded-2xl bg-terracotta text-white px-5 py-2.5 text-sm font-bold shadow-sm hover:opacity-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>开始错题重练 ({items.filter((m) => !m.resolved).length})</span>
          </button>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'ALL', label: '全部来源' },
            { id: 'CO', label: 'CO 听力' },
            { id: 'MSL', label: 'MSL 语法' },
            { id: 'CE', label: 'CE 阅读' },
            { id: 'lesson', label: '阶梯课程' },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setSecFilter(f.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              secFilter === f.id
                ? 'bg-ink text-white border-ink'
                : 'bg-card border-border text-ink-muted hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {items.map((m) => (
          <div
            key={m.id}
            className={`rounded-2xl bg-card border p-4 md:p-5 space-y-3 shadow-xs ${
              m.resolved ? 'border-sage/30 opacity-75' : 'border-border'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center flex-wrap gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-cobalt-soft text-cobalt">
                  {m.section ? `TCF ${m.section}` : '阶梯课'}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-surface text-ink-muted">
                  {m.level}
                </span>
                {m.resolved && (
                  <span className="text-[11px] font-semibold text-sage">✓ 已攻克</span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {!m.resolved && (
                  <button
                    type="button"
                    onClick={() => startRetry([m])}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium bg-cobalt-soft text-cobalt border border-cobalt/20 hover:bg-cobalt hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>重练</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resolveMistake(m.id, !m.resolved)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                    m.resolved
                      ? 'bg-surface text-ink-muted border-border'
                      : 'bg-sage-soft text-sage border-sage/25 hover:bg-sage hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{m.resolved ? '移回待巩固' : '标为已掌握'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeMistake(m.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-terracotta hover:bg-terracotta-soft cursor-pointer"
                  title="删除记录"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {m.displayFr && (
              <div className="rounded-xl bg-paper border border-border px-3.5 py-2.5 flex items-start justify-between gap-2">
                <span className="font-fr text-sm text-ink leading-relaxed">{m.displayFr}</span>
                <AudioButton text={m.displayFr} size="sm" variant="ghost" />
              </div>
            )}

            <div className="text-sm font-bold text-ink">{m.prompt}</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl px-3 py-2 bg-terracotta-soft border border-terracotta/25 text-terracotta">
                当时作答：<strong>{m.userAnswer}</strong>
              </div>
              <div className="rounded-xl px-3 py-2 bg-sage-soft border border-sage/25 text-sage">
                正确答案：<strong>{m.correctAnswer}</strong>
              </div>
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">{m.explanation}</p>

            <AiExplainCard
              prompt={m.prompt}
              displayFr={m.displayFr}
              userAnswer={m.userAnswer}
              correctAnswer={m.correctAnswer}
              explanation={m.explanation}
              section={m.section ? `TCF ${m.section}` : '课程练习'}
              onOpenSettings={onOpenSettings}
            />
          </div>
        ))}

        {items.length === 0 && (
          <div className="rounded-3xl bg-card border border-border p-10 text-center space-y-2">
            <div className="text-3xl">🎉</div>
            <div className="text-base font-bold text-ink">
              {filter === 'unresolved' ? '暂无待巩固错题' : '错题本还是空的'}
            </div>
            <p className="text-xs text-ink-muted">
              做课后练习或 TCF 模考时答错的题目会自动收集到这里。
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
