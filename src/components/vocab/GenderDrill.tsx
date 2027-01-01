import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, XCircle } from 'lucide-react';
import { StudyLevel } from '../../types';
import { ALL_VOCABULARY } from '../../data/banks';
import { useApp } from '../../context/AppContext';
import { AudioButton } from '../common/AudioButton';
import { stopSpeaking } from '../../utils/tts';

const LEVEL_FILTERS: ('ALL' | StudyLevel)[] = ['ALL', 'A0', 'A1', 'A2', 'B1', 'B2'];

function pickRandomIndex(length: number, avoidIndex?: number): number {
  if (length <= 1) return 0;
  let idx = Math.floor(Math.random() * length);
  if (idx === avoidIndex) idx = (idx + 1) % length;
  return idx;
}

export const GenderDrill: React.FC = () => {
  const { state, recordGenderResult } = useApp();
  const [level, setLevel] = useState<'ALL' | StudyLevel>('ALL');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [picked, setPicked] = useState<'m' | 'f' | null>(null);
  const [streak, setStreak] = useState(0);

  const nounPool = useMemo(
    () =>
      ALL_VOCABULARY.filter(
        (w) => (w.gender === 'm' || w.gender === 'f') && (level === 'ALL' || w.level === level)
      ),
    [level]
  );

  const word = nounPool[currentIndex % Math.max(1, nounPool.length)];

  useEffect(() => {
    setCurrentIndex(0);
    setPicked(null);
    stopSpeaking();
  }, [level]);

  const handlePick = (choice: 'm' | 'f') => {
    if (picked || !word) return;
    setPicked(choice);
    const ok = choice === word.gender;
    const nextStreak = ok ? streak + 1 : 0;
    setStreak(nextStreak);
    recordGenderResult(ok, nextStreak);
  };

  const handleNext = () => {
    stopSpeaking();
    setPicked(null);
    setCurrentIndex((prev) => pickRandomIndex(nounPool.length, prev));
  };

  const accuracy =
    state.genderStats.total > 0
      ? Math.round((state.genderStats.correct / state.genderStats.total) * 100)
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {LEVEL_FILTERS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                level === lvl
                  ? 'bg-cobalt text-white'
                  : 'bg-card border border-border text-ink-muted hover:text-ink'
              }`}
            >
              {lvl === 'ALL' ? '全部' : lvl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft text-gold px-2.5 py-1 font-semibold">
            <Flame className="w-3.5 h-3.5" />
            连对 {streak}
          </span>
          <span className="rounded-full bg-surface px-2.5 py-1 text-ink-muted font-medium">
            总正确率 {accuracy}%（{state.genderStats.correct}/{state.genderStats.total}）
          </span>
        </div>
      </div>

      {word && (
        <div className="rounded-3xl bg-card border border-border p-6 md:p-8 shadow-sm text-center space-y-6">
          <div className="flex items-center justify-center gap-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface text-ink-muted">
              {word.level} · 名词阴阳性快练（共 {nounPool.length} 词）
            </span>
          </div>

          <div className="space-y-2 py-2">
            <div className="font-fr text-4xl md:text-5xl font-bold text-ink">
              {picked ? (
                <span>
                  <span
                    className={
                      word.gender === 'm' ? 'text-cobalt' : 'text-terracotta'
                    }
                  >
                    {word.gender === 'm' ? 'un / le ' : 'une / la '}
                  </span>
                  {word.french}
                </span>
              ) : (
                <>
                  <span className="text-ink-muted/35 mr-2">____</span>
                  {word.french}
                </>
              )}
            </div>
            <div className="text-sm font-mono text-ink-muted">{word.ipa}</div>
            <div className="text-base font-medium text-ink mt-1">{word.chinese}</div>
            <div className="pt-2 flex justify-center">
              <AudioButton
                text={picked ? `${word.gender === 'm' ? 'un' : 'une'} ${word.french}` : word.french}
                size="sm"
                showSlow
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 max-w-md mx-auto">
            <button
              type="button"
              disabled={picked !== null}
              onClick={() => handlePick('m')}
              className={`rounded-2xl border-2 py-5 px-3 transition-all cursor-pointer active:scale-[0.98] ${
                picked === null
                  ? 'bg-cobalt-soft/50 border-cobalt/25 text-cobalt hover:bg-cobalt hover:text-white hover:border-cobalt'
                  : word.gender === 'm'
                    ? 'bg-sage-soft border-sage text-sage'
                    : picked === 'm'
                      ? 'bg-terracotta-soft border-terracotta text-terracotta'
                      : 'bg-surface border-border text-ink-muted opacity-55'
              }`}
            >
              <div className="font-fr text-2xl font-bold">le / un</div>
              <div className="text-xs font-semibold mt-1">阳性 masculin</div>
            </button>
            <button
              type="button"
              disabled={picked !== null}
              onClick={() => handlePick('f')}
              className={`rounded-2xl border-2 py-5 px-3 transition-all cursor-pointer active:scale-[0.98] ${
                picked === null
                  ? 'bg-terracotta-soft/60 border-terracotta/25 text-terracotta hover:bg-terracotta hover:text-white hover:border-terracotta'
                  : word.gender === 'f'
                    ? 'bg-sage-soft border-sage text-sage'
                    : picked === 'f'
                      ? 'bg-terracotta-soft border-terracotta text-terracotta'
                      : 'bg-surface border-border text-ink-muted opacity-55'
              }`}
            >
              <div className="font-fr text-2xl font-bold">la / une</div>
              <div className="text-xs font-semibold mt-1">阴性 féminin</div>
            </button>
          </div>

          {picked && (
            <div className="max-w-md mx-auto space-y-3 animate-fade-up text-left">
              <div
                className={`rounded-2xl border p-4 flex items-start gap-2.5 ${
                  picked === word.gender
                    ? 'bg-sage-soft border-sage/30'
                    : 'bg-terracotta-soft border-terracotta/30'
                }`}
              >
                {picked === word.gender ? (
                  <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                )}
                <div className="text-xs leading-relaxed text-ink">
                  <div
                    className={`font-bold text-sm mb-1 ${
                      picked === word.gender ? 'text-sage' : 'text-terracotta'
                    }`}
                  >
                    {picked === word.gender
                      ? '判断正确！'
                      : `答错了，这是${word.gender === 'm' ? '阳性 (le / un)' : '阴性 (la / une)'}名词`}
                  </div>
                  <p>{word.tip}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>下一词</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Suffix quick cheat sheet */}
      <div className="rounded-2xl bg-card border border-border p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-cobalt-soft/60 p-3">
          <div className="font-bold text-cobalt mb-1">常见阳性后缀（~80% 准）</div>
          <div className="text-ink leading-relaxed">
            -age, -ment, -eau, -et, -in, -isme, -if, -ème
          </div>
          <div className="text-ink-muted mt-1">陷阱例外：une plage, une eau, une image, une page</div>
        </div>
        <div className="rounded-xl bg-terracotta-soft/70 p-3">
          <div className="font-bold text-terracotta mb-1">常见阴性后缀（~90% 准）</div>
          <div className="text-ink leading-relaxed">
            -tion, -sion, -té, -ture, -tude, -ette, -ance/-ence, -ée
          </div>
          <div className="text-ink-muted mt-1">陷阱例外：un musée, un lycée, le silence, un problème</div>
        </div>
      </div>
    </div>
  );
};
