import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, XCircle } from 'lucide-react';
import {
  generateNumberDrill,
  NumberDrillCategory,
  NumberDrillQuestion,
} from '../../utils/numberDrill';
import { useApp } from '../../context/AppContext';
import { AudioButton } from '../common/AudioButton';
import { stopSpeaking } from '../../utils/tts';

const CATEGORIES: { id: NumberDrillCategory; label: string }[] = [
  { id: 'all', label: '混合挑战' },
  { id: 'numbers', label: '数字 60–999' },
  { id: 'time', label: '时间报点' },
  { id: 'dates', label: '日期年份' },
  { id: 'prices_phones', label: '价格与电话' },
];

export const NumberDateDrill: React.FC = () => {
  const { state, recordNumberDrillResult } = useApp();
  const [category, setCategory] = useState<NumberDrillCategory>('all');
  const [inputMode, setInputMode] = useState<'mcq' | 'type'>('mcq');
  const [question, setQuestion] = useState<NumberDrillQuestion>(() => generateNumberDrill('all'));
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [streak, setStreak] = useState(0);

  const loadNext = (cat = category) => {
    stopSpeaking();
    setQuestion(generateNumberDrill(cat));
    setPicked(null);
    setTyped('');
    setChecked(false);
    setIsCorrect(false);
  };

  const handleCategory = (cat: NumberDrillCategory) => {
    setCategory(cat);
    loadNext(cat);
  };

  const handlePick = (idx: number) => {
    if (checked) return;
    const ok = idx === question.correctIndex;
    setPicked(idx);
    setChecked(true);
    setIsCorrect(ok);
    setStreak((s) => (ok ? s + 1 : 0));
    recordNumberDrillResult(ok);
  };

  const handleCheckTyped = () => {
    if (checked || !typed.trim()) return;
    const cleaned = typed.trim().replace(/\s+/g, '').toLowerCase();
    const ok = question.inputAccepted.some(
      (acc) => acc.replace(/\s+/g, '').toLowerCase() === cleaned
    );
    setChecked(true);
    setIsCorrect(ok);
    setStreak((s) => (ok ? s + 1 : 0));
    recordNumberDrillResult(ok);
  };

  const totalAcc =
    state.listeningStats.numberTotal > 0
      ? Math.round((state.listeningStats.numberCorrect / state.listeningStats.numberTotal) * 100)
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCategory(c.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                category === c.id
                  ? 'bg-cobalt text-white border-cobalt'
                  : 'bg-card border-border text-ink-muted hover:text-ink'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-lg bg-surface p-0.5 text-[11px] font-semibold border border-border">
          <button
            type="button"
            onClick={() => {
              setInputMode('mcq');
              setChecked(false);
              setPicked(null);
            }}
            className={`px-2.5 py-1 rounded-md cursor-pointer ${
              inputMode === 'mcq' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
            }`}
          >
            四选一
          </button>
          <button
            type="button"
            onClick={() => {
              setInputMode('type');
              setChecked(false);
              setTyped('');
            }}
            className={`px-2.5 py-1 rounded-md cursor-pointer ${
              inputMode === 'type' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
            }`}
          >
            手输数字
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-ink-muted px-1">
        <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft text-gold px-2.5 py-1 font-semibold">
          <Flame className="w-3.5 h-3.5" />
          当前连对 {streak}
        </span>
        <span>
          历史正确率 <strong className="text-ink">{totalAcc}%</strong>（{state.listeningStats.numberCorrect}/{state.listeningStats.numberTotal}）
        </span>
      </div>

      <div className="rounded-3xl bg-card border border-border p-6 md:p-7 shadow-sm space-y-5">
        <div className="text-center space-y-3">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-terracotta-soft text-terracotta">
            {question.categoryLabel}
          </span>
          <p className="text-sm text-ink-muted">点击播放法语音频，听出准确数字、时间、日期或价格</p>
          <div className="flex justify-center pt-1">
            <AudioButton text={question.spokenFr} label="播放音频" variant="primary" size="lg" showSlow />
          </div>
        </div>

        {inputMode === 'mcq' ? (
          <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
            {question.options.map((opt, idx) => {
              const isRight = idx === question.correctIndex;
              const isPicked = picked === idx;
              let cls = 'bg-paper border-border text-ink hover:border-cobalt/50 hover:bg-cobalt-soft/40';
              if (checked) {
                if (isRight) cls = 'bg-sage-soft border-sage text-sage font-bold';
                else if (isPicked) cls = 'bg-terracotta-soft border-terracotta text-terracotta';
                else cls = 'bg-paper border-border/60 text-ink-muted opacity-55';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={checked}
                  onClick={() => handlePick(idx)}
                  className={`rounded-2xl border-2 py-4 px-3 text-base md:text-lg font-mono font-bold transition-all cursor-pointer disabled:cursor-default ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="max-w-sm mx-auto flex gap-2">
            <input
              type="text"
              value={typed}
              disabled={checked}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !checked) handleCheckTyped();
              }}
              placeholder={
                question.category === 'time'
                  ? '例：14:15'
                  : question.category === 'dates'
                    ? '例：2026/05/01 或 5月1日'
                    : question.category === 'prices_phones'
                      ? '例：47,90 或 0674829115'
                      : '输入阿拉伯数字'
              }
              className="flex-1 h-11 px-4 rounded-xl bg-paper border-2 border-border font-mono text-base focus:outline-none focus:border-cobalt"
            />
            {!checked && (
              <button
                type="button"
                disabled={!typed.trim()}
                onClick={handleCheckTyped}
                className="px-5 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark disabled:opacity-40 cursor-pointer"
              >
                核对
              </button>
            )}
          </div>
        )}

        {checked && (
          <div className="space-y-3 animate-fade-up max-w-lg mx-auto">
            <div
              className={`rounded-2xl border p-4 flex items-start gap-2.5 ${
                isCorrect ? 'bg-sage-soft border-sage/30' : 'bg-terracotta-soft border-terracotta/30'
              }`}
            >
              {isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed text-ink">
                <div className={`text-sm font-bold ${isCorrect ? 'text-sage' : 'text-terracotta'}`}>
                  {isCorrect ? `听对了！答案：${question.displayAnswer}` : `正确答案：${question.displayAnswer}`}
                </div>
                <p className="font-fr text-sm font-semibold mt-1">{question.spokenFr}</p>
                <p className="text-ink-muted mt-1">{question.hintZh}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => loadNext()}
              className="w-full py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>再来一题</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
