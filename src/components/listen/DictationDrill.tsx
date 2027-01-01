import React, { useMemo, useState } from 'react';
import { ArrowRight, HelpCircle, Play, Square, Volume2 } from 'lucide-react';
import { CefrLevel } from '../../types';
import { ALL_TCF_QUESTIONS } from '../../data/banks';
import { useApp } from '../../context/AppContext';
import { diffFrenchText, DiffResult, tokenizeFrench } from '../../utils/textDiff';
import { speakFrench, stopSpeaking } from '../../utils/tts';
import { FrenchKeyboard } from '../common/FrenchKeyboard';

const LEVEL_FILTERS: ('ALL' | Exclude<CefrLevel, 'A0'>)[] = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'];

function splitFirstSentence(script: string): string {
  // Keep sentences short enough to dictate comfortably
  const parts = script.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (parts.length <= 1) return script;
  return parts[0].length >= 25 ? parts[0] : `${parts[0]} ${parts[1]}`;
}

export const DictationDrill: React.FC = () => {
  const { state, recordDictationResult } = useApp();
  const [level, setLevel] = useState<'ALL' | Exclude<CefrLevel, 'A0'>>('A1');
  const [itemIdx, setItemIdx] = useState(0);
  const [rate, setRate] = useState<number>(0.85);
  const [speaking, setSpeaking] = useState(false);
  const [input, setInput] = useState('');
  const [hintCount, setHintCount] = useState(0);
  const [diff, setDiff] = useState<DiffResult | null>(null);

  const pool = useMemo(
    () =>
      ALL_TCF_QUESTIONS.filter(
        (q) => q.section === 'CO' && q.audioScript && (level === 'ALL' || q.level === level)
      ),
    [level]
  );

  const currentQ = pool[itemIdx % Math.max(1, pool.length)];
  const targetSentence = currentQ ? splitFirstSentence(currentQ.audioScript || '') : '';
  const targetTokens = useMemo(() => tokenizeFrench(targetSentence), [targetSentence]);

  const handlePlay = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakFrench(targetSentence, {
      rate,
      voiceURI: state.tts.voiceURI,
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleCheck = () => {
    if (!targetSentence) return;
    const result = diffFrenchText(targetSentence, input);
    setDiff(result);
    recordDictationResult(result.accuracyPct);
  };

  const handleNext = () => {
    stopSpeaking();
    setSpeaking(false);
    setItemIdx((i) => (i + 1) % Math.max(1, pool.length));
    setInput('');
    setHintCount(0);
    setDiff(null);
  };

  const handleHintWord = () => {
    if (hintCount >= targetTokens.length) return;
    const nextWord = targetTokens[hintCount];
    setHintCount((c) => c + 1);
    setInput((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${nextWord} ` : `${nextWord} `;
    });
  };

  const avgScore =
    state.listeningStats.dictationDone > 0
      ? Math.round(state.listeningStats.dictationScoreSum / state.listeningStats.dictationDone)
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {LEVEL_FILTERS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                stopSpeaking();
                setLevel(lvl);
                setItemIdx(0);
                setInput('');
                setHintCount(0);
                setDiff(null);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                level === lvl
                  ? 'bg-cobalt text-white border-cobalt'
                  : 'bg-card border-border text-ink-muted hover:text-ink'
              }`}
            >
              {lvl === 'ALL' ? '全部' : lvl}
            </button>
          ))}
        </div>

        <span className="text-xs text-ink-muted">
          已完成 <strong className="text-ink">{state.listeningStats.dictationDone}</strong> 句 · 平均准确率{' '}
          <strong className="text-cobalt">{avgScore}%</strong>
        </span>
      </div>

      {currentQ && (
        <div className="rounded-3xl bg-card border border-border p-5 md:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                {currentQ.level}
              </span>
              {currentQ.scenario && (
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-terracotta-soft text-terracotta">
                  {currentQ.scenario}
                </span>
              )}
              <span className="text-xs text-ink-muted">
                第 {(itemIdx % pool.length) + 1}/{pool.length} 句（共 {targetTokens.length} 词）
              </span>
            </div>

            <div className="inline-flex rounded-lg bg-surface p-0.5 border border-border text-[11px] font-semibold">
              {[0.7, 0.85, 1.0].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRate(r)}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    rate === r ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  {r.toFixed(2).replace(/\.00$/, '.0')}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center py-2">
            <button
              type="button"
              onClick={handlePlay}
              className={`inline-flex items-center gap-2.5 rounded-full bg-cobalt text-white px-7 py-3.5 text-sm font-bold shadow-sm hover:bg-cobalt-dark cursor-pointer transition-all ${
                speaking ? 'speaking-pulse' : ''
              }`}
            >
              {speaking ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>停止播放</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>播放听写原句 ({rate}x)</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5">
            <textarea
              rows={3}
              value={input}
              disabled={diff !== null}
              onChange={(e) => setInput(e.target.value)}
              placeholder="听完后在这里输入你听到的法语句子（忽略标点符号，重点拼对单词与变音符号）…"
              className="font-fr w-full rounded-2xl bg-paper border-2 border-border p-4 text-base text-ink focus:outline-none focus:border-cobalt resize-none"
            />

            {!diff && (
              <>
                <FrenchKeyboard onInsert={(ch) => setInput((prev) => prev + ch)} />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={hintCount >= targetTokens.length}
                    onClick={handleHintWord}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-surface hover:bg-cobalt-soft text-xs font-semibold text-ink px-3.5 py-2 border border-border cursor-pointer disabled:opacity-40"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-gold" />
                    <span>提示下一个词 ({hintCount}/{targetTokens.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCheck}
                    className="inline-flex items-center gap-2 rounded-xl bg-cobalt text-white px-6 py-2.5 text-sm font-bold hover:bg-cobalt-dark cursor-pointer"
                  >
                    核对听写
                  </button>
                </div>
              </>
            )}
          </div>

          {diff && (
            <div className="space-y-4 animate-fade-up">
              <div className="rounded-2xl bg-paper border border-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-ink">
                    听写准确率：
                    <span
                      className={`ml-1 text-lg ${
                        diff.accuracyPct >= 85
                          ? 'text-sage'
                          : diff.accuracyPct >= 60
                            ? 'text-gold'
                            : 'text-terracotta'
                      }`}
                    >
                      {diff.accuracyPct}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-ink-muted">
                    <span className="text-sage font-semibold">● 准确</span>
                    <span className="text-gold font-semibold">● 变音符偏差</span>
                    <span className="text-terracotta font-semibold">● 错误/漏词</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 font-fr text-base leading-relaxed">
                  {diff.tokens.map((t, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded-lg border ${
                        t.status === 'exact'
                          ? 'bg-sage-soft border-sage/30 text-sage'
                          : t.status === 'accent_warn'
                            ? 'bg-gold-soft border-gold/35 text-gold'
                            : 'bg-terracotta-soft border-terracotta/30 text-terracotta'
                      }`}
                      title={
                        t.status === 'exact'
                          ? '拼写完全正确'
                          : t.status === 'accent_warn'
                            ? `你写了 "${t.actual}"，注意变音符/大小写`
                            : t.actual
                              ? `你写了 "${t.actual}"`
                              : '漏掉了这个词'
                      }
                    >
                      {t.expected}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-border/70 text-xs text-ink-muted space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-cobalt" />
                    <span className="font-fr text-sm text-ink font-semibold">{targetSentence}</span>
                  </div>
                  <p>{currentQ.explanationZh}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="w-full py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>下一句听写</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
