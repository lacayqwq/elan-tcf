import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Dumbbell, XCircle } from 'lucide-react';
import { VerbEntry, VerbPersonKey, VerbTense } from '../../types';
import { formatPronounWithForm, VERB_PERSONS, VERB_TENSES, VERBS } from '../../data/verbs';
import { useApp } from '../../context/AppContext';
import { AudioButton } from '../common/AudioButton';
import { FrenchKeyboard } from '../common/FrenchKeyboard';
import { stopSpeaking } from '../../utils/tts';

interface DrillPrompt {
  verb: VerbEntry;
  tense: VerbTense;
  person: VerbPersonKey;
  answer: string;
  options: string[];
}

function normalizeFr(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ');
}

function buildDrillPrompt(selectedTenses: VerbTense[]): DrillPrompt {
  const poolTenses = selectedTenses.length > 0 ? selectedTenses : ['present'];
  const tense = poolTenses[Math.floor(Math.random() * poolTenses.length)] as VerbTense;
  const verb = VERBS[Math.floor(Math.random() * VERBS.length)];
  const forms = verb.conjugations[tense];
  const validPersons = (Object.keys(forms) as VerbPersonKey[]).filter((k) => Boolean(forms[k]));
  const person = validPersons[Math.floor(Math.random() * validPersons.length)];
  const answer = forms[person]!;

  // Build 3 plausible distractors from same verb or same tense
  const distractorSet = new Set<string>();
  Object.values(verb.conjugations).forEach((tObj) => {
    Object.values(tObj).forEach((f) => {
      if (f && f !== answer) distractorSet.add(f);
    });
  });
  if (distractorSet.size < 3) {
    VERBS.forEach((v) => {
      const f = v.conjugations[tense][person];
      if (f && f !== answer) distractorSet.add(f);
    });
  }
  const distractors = Array.from(distractorSet)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const options = [answer, ...distractors].sort(() => Math.random() - 0.5);

  return { verb, tense, person, answer, options };
}

export const VerbTrainer: React.FC = () => {
  const { state, recordVerbResult } = useApp();
  const [subMode, setSubMode] = useState<'table' | 'drill'>('table');
  const [selectedVerbId, setSelectedVerbId] = useState(VERBS[0].id);
  const [selectedTense, setSelectedTense] = useState<VerbTense>('present');

  // Drill states
  const [drillTenses, setDrillTenses] = useState<VerbTense[]>(['present', 'passe_compose']);
  const [inputMode, setInputMode] = useState<'mcq' | 'type'>('mcq');
  const [prompt, setPrompt] = useState<DrillPrompt>(() => buildDrillPrompt(['present', 'passe_compose']));
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const activeVerb = useMemo(
    () => VERBS.find((v) => v.id === selectedVerbId) || VERBS[0],
    [selectedVerbId]
  );

  const toggleDrillTense = (t: VerbTense) => {
    setDrillTenses((prev) => {
      if (prev.includes(t)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== t);
      }
      return [...prev, t];
    });
  };

  const nextQuestion = (tenses = drillTenses) => {
    stopSpeaking();
    setPrompt(buildDrillPrompt(tenses));
    setPickedOption(null);
    setTypedAnswer('');
    setChecked(false);
    setIsCorrect(false);
  };

  const checkMcq = (opt: string) => {
    if (checked) return;
    const ok = opt === prompt.answer;
    setPickedOption(opt);
    setIsCorrect(ok);
    setChecked(true);
    recordVerbResult(ok);
  };

  const checkTyped = () => {
    if (checked || !typedAnswer.trim()) return;
    const ok = normalizeFr(typedAnswer) === normalizeFr(prompt.answer);
    setIsCorrect(ok);
    setChecked(true);
    recordVerbResult(ok);
  };

  const tenseInfo = VERB_TENSES.find((t) => t.id === prompt.tense)!;
  const accuracy =
    state.verbStats.total > 0
      ? Math.round((state.verbStats.correct / state.verbStats.total) * 100)
      : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-surface p-1 border border-border">
          <button
            type="button"
            onClick={() => setSubMode('table')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subMode === 'table' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>变位查询表 ({VERBS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubMode('drill')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subMode === 'drill' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>变位刷题</span>
          </button>
        </div>

        <span className="text-xs text-ink-muted">
          变位练习正确率 <strong className="text-ink">{accuracy}%</strong>（{state.verbStats.correct}/{state.verbStats.total}）
        </span>
      </div>

      {subMode === 'table' ? (
        <div className="space-y-4">
          {/* Verb selector pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {VERBS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVerbId(v.id)}
                className={`shrink-0 font-fr px-3 py-1.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                  selectedVerbId === v.id
                    ? 'bg-cobalt text-white border-cobalt'
                    : 'bg-card border-border text-ink hover:border-cobalt/40'
                }`}
              >
                {v.infinitive}
              </button>
            ))}
          </div>

          <div className="rounded-3xl bg-card border border-border overflow-hidden shadow-xs">
            {/* Verb Header */}
            <div className="p-5 bg-paper/70 border-b border-border flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center flex-wrap gap-2">
                  <h3 className="font-fr text-3xl font-bold text-ink">{activeVerb.infinitive}</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                    {activeVerb.group}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-surface text-ink-muted">
                    {activeVerb.level}
                  </span>
                </div>
                <div className="text-sm text-ink mt-1">
                  释义：<strong>{activeVerb.chinese}</strong> · 助动词：
                  <span className="font-fr font-semibold text-terracotta">
                    {activeVerb.auxiliary}
                  </span>
                  {' · '}过去分词：<span className="font-fr font-semibold">{activeVerb.pastParticiple}</span>
                </div>
                <p className="text-xs text-ink-muted mt-1.5 max-w-xl leading-relaxed">
                  {activeVerb.hint}
                </p>
              </div>
              <AudioButton text={activeVerb.infinitive} label="原形朗读" size="sm" />
            </div>

            {/* Tense tabs */}
            <div className="px-4 py-2.5 border-b border-border/70 flex gap-1.5 overflow-x-auto bg-card">
              {VERB_TENSES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTense(t.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    selectedTense === t.id
                      ? 'bg-ink text-white'
                      : 'bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label} <span className="opacity-70 ml-0.5">{t.cefr}</span>
                </button>
              ))}
            </div>

            {/* Conjugation rows */}
            <div className="divide-y divide-border/70">
              {VERB_PERSONS.map((p) => {
                const form = activeVerb.conjugations[selectedTense][p.key];
                if (!form) return null;
                const speakText = formatPronounWithForm(p.key, form);
                return (
                  <div
                    key={p.key}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-paper/50"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-fr text-sm text-ink-muted w-24 shrink-0">
                        {p.label}
                      </span>
                      <span className="font-fr text-lg font-bold text-ink">{form}</span>
                    </div>
                    <AudioButton text={speakText} size="sm" variant="ghost" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Tense selectors */}
          <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-muted">选择要刷的时态（可多选）：</span>
              <div className="inline-flex rounded-lg bg-surface p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('mcq');
                    setChecked(false);
                    setPickedOption(null);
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
                    setTypedAnswer('');
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    inputMode === 'type' ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  拼写输入
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VERB_TENSES.map((t) => {
                const active = drillTenses.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleDrillTense(t.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-cobalt-soft border-cobalt text-cobalt'
                        : 'bg-paper border-border text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question card */}
          <div className="rounded-3xl bg-card border border-border p-6 shadow-sm space-y-5">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full bg-terracotta-soft text-terracotta">
                {tenseInfo.label} · {tenseInfo.labelFr}
              </div>
              <div className="font-fr text-3xl md:text-4xl font-bold text-ink pt-1">
                {prompt.verb.infinitive}
                <span className="text-base font-sans font-normal text-ink-muted ml-2">
                  （{prompt.verb.chinese}）
                </span>
              </div>
              <div className="text-sm text-ink-muted">
                请写出人称 <strong className="font-fr text-cobalt text-base">{prompt.person === 'je' ? "je / j'" : prompt.person}</strong> 的变位形式
                {prompt.verb.impersonal && '（无人称动词）'}
              </div>
            </div>

            {inputMode === 'mcq' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {prompt.options.map((opt) => {
                  const right = opt === prompt.answer;
                  const chosen = pickedOption === opt;
                  let cls = 'bg-paper border-border text-ink hover:border-cobalt/50 hover:bg-cobalt-soft/40';
                  if (checked) {
                    if (right) cls = 'bg-sage-soft border-sage text-sage font-bold';
                    else if (chosen && !right) cls = 'bg-terracotta-soft border-terracotta text-terracotta';
                    else cls = 'bg-paper border-border/60 text-ink-muted opacity-55';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={checked}
                      onClick={() => checkMcq(opt)}
                      className={`font-fr rounded-2xl border-2 px-4 py-3.5 text-lg transition-all cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 max-w-md mx-auto">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={typedAnswer}
                    disabled={checked}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !checked) checkTyped();
                    }}
                    placeholder="只输入变位动词（如 ai parlé）"
                    className="font-fr flex-1 h-11 px-4 rounded-xl bg-paper border-2 border-border text-base focus:outline-none focus:border-cobalt"
                  />
                  {!checked && (
                    <button
                      type="button"
                      disabled={!typedAnswer.trim()}
                      onClick={checkTyped}
                      className="px-5 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark disabled:opacity-40 cursor-pointer"
                    >
                      检查
                    </button>
                  )}
                </div>
                {!checked && (
                  <FrenchKeyboard
                    onInsert={(ch) => setTypedAnswer((prev) => prev + ch)}
                    className="justify-center"
                  />
                )}
              </div>
            )}

            {checked && (
              <div className="space-y-3 animate-fade-up">
                <div
                  className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                    isCorrect ? 'bg-sage-soft border-sage/30' : 'bg-terracotta-soft border-terracotta/30'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-sage shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs leading-relaxed">
                      <div className={`text-sm font-bold ${isCorrect ? 'text-sage' : 'text-terracotta'}`}>
                        {isCorrect
                          ? `回答正确！${formatPronounWithForm(prompt.person, prompt.answer)}`
                          : `正确答案：${formatPronounWithForm(prompt.person, prompt.answer)}`}
                      </div>
                      <p className="text-ink mt-1">{prompt.verb.hint}</p>
                    </div>
                  </div>
                  <AudioButton text={formatPronounWithForm(prompt.person, prompt.answer)} size="sm" />
                </div>

                <button
                  type="button"
                  onClick={() => nextQuestion()}
                  className="w-full py-3 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>下一题</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
