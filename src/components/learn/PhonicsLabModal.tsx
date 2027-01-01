import React, { useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { FRENCH_ALPHABET, FRENCH_DIACRITICS, PHONICS_RULES } from '../../data/phonics';
import { speakFrench, stopSpeaking } from '../../utils/tts';
import { useApp } from '../../context/AppContext';
import { AudioButton } from '../common/AudioButton';

interface PhonicsLabModalProps {
  open: boolean;
  onClose: () => void;
}

type LabTab = 'alphabet' | 'diacritics' | 'rules';

export const PhonicsLabModal: React.FC<PhonicsLabModalProps> = ({ open, onClose }) => {
  const { state } = useApp();
  const [tab, setTab] = useState<LabTab>('alphabet');
  const [activeLetter, setActiveLetter] = useState(FRENCH_ALPHABET[0]);
  const [ruleCategory, setRuleCategory] = useState<string>('全部');

  if (!open) return null;

  const categories = ['全部', '元音组合', '鼻化元音', '辅音规律', '词尾与联诵'];
  const filteredRules =
    ruleCategory === '全部'
      ? PHONICS_RULES
      : PHONICS_RULES.filter((r) => r.category === ruleCategory);

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-end md:items-center justify-center p-0 md:p-5">
      <div className="w-full md:max-w-3xl h-[92vh] md:h-[84vh] bg-paper rounded-t-3xl md:rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-fade-up">
        {/* Header */}
        <div className="px-5 py-4 bg-card border-b border-border flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-terracotta-soft text-terracotta mb-1">
              A0 零基础入门神器
            </span>
            <h2 className="text-lg font-bold text-ink">法语语音拼读实验室</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub tabs */}
        <div className="px-5 pt-3 pb-2 bg-card border-b border-border/70 flex gap-2 overflow-x-auto">
          {[
            { id: 'alphabet' as const, label: '26 字母表' },
            { id: 'diacritics' as const, label: '变音符号 (é è ç)' },
            { id: 'rules' as const, label: '18 条拼读规则' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-cobalt text-white'
                  : 'bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {tab === 'alphabet' && (
            <div className="space-y-4">
              {/* Spotlight card */}
              <div className="rounded-2xl bg-card border border-border p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-cobalt-soft text-cobalt flex items-center justify-center font-fr text-2xl font-bold shrink-0">
                    {activeLetter.letter}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-fr text-lg font-bold text-ink">
                        {activeLetter.name}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface text-ink-muted">
                        {activeLetter.ipa}
                      </span>
                    </div>
                    <p className="text-sm text-ink mt-1">{activeLetter.zhCue}</p>
                    <p className="text-xs text-ink-muted mt-1">
                      例词：<span className="font-fr text-ink font-medium">{activeLetter.exampleFr}</span>（{activeLetter.exampleZh}）
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <AudioButton text={activeLetter.name} label="读字母" variant="primary" size="sm" />
                  <AudioButton text={activeLetter.exampleFr} label={activeLetter.exampleFr} showSlow size="sm" />
                </div>
              </div>

              <p className="text-xs text-ink-muted">点击任意字母卡片即可发声并查看口型提示：</p>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {FRENCH_ALPHABET.map((item) => {
                  const selected = item.letter === activeLetter.letter;
                  return (
                    <button
                      key={item.letter}
                      type="button"
                      onClick={() => {
                        setActiveLetter(item);
                        speakFrench(item.exampleFr, {
                          rate: Math.min(0.88, state.tts.rate || 0.85),
                          voiceURI: state.tts.voiceURI,
                        });
                      }}
                      className={`rounded-xl p-3 text-left border transition-all active:scale-95 cursor-pointer ${
                        selected
                          ? 'bg-cobalt-soft border-cobalt text-cobalt shadow-xs'
                          : 'bg-card border-border hover:border-cobalt/40 text-ink'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-fr text-lg font-bold">{item.letter.split(' ')[0]}</span>
                        <Volume2 className={`w-3.5 h-3.5 ${selected ? 'text-cobalt' : 'text-ink-muted/60'}`} />
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted mt-0.5">{item.ipa}</div>
                      <div className="text-[11px] truncate mt-1">{item.exampleFr}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'diacritics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {FRENCH_DIACRITICS.map((d) => (
                <div
                  key={d.symbol}
                  className="rounded-2xl bg-card border border-border p-4 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="min-w-[56px] h-12 px-2 rounded-xl bg-terracotta-soft text-terracotta font-fr text-xl font-bold flex items-center justify-center">
                      {d.symbol}
                    </div>
                    <div>
                      <div className="font-bold text-ink text-sm">{d.nameZh}</div>
                      <div className="font-fr text-xs text-ink-muted">{d.nameFr}</div>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-muted">{d.effect}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {d.examples.map((ex) => (
                      <button
                        key={ex.fr}
                        type="button"
                        onClick={() =>
                          speakFrench(ex.fr, {
                            rate: state.tts.rate || 0.85,
                            voiceURI: state.tts.voiceURI,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-surface hover:bg-cobalt-soft hover:text-cobalt border border-border px-2.5 py-1.5 text-xs transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3 text-cobalt" />
                        <span className="font-fr font-semibold">{ex.fr}</span>
                        <span className="text-ink-muted">{ex.zh}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'rules' && (
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRuleCategory(cat)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      ruleCategory === cat
                        ? 'bg-ink text-white border-ink'
                        : 'bg-card text-ink-muted border-border hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-2xl bg-card border border-border p-4 flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-surface text-ink-muted">
                            {rule.category}
                          </span>
                          <h4 className="font-fr text-base font-bold text-cobalt mt-1">
                            {rule.pattern}
                          </h4>
                        </div>
                        <span className="text-xs font-mono px-2 py-1 rounded-lg bg-cobalt-soft text-cobalt shrink-0">
                          {rule.ipa}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-terracotta mb-1">
                        口诀：{rule.zhCue}
                      </p>
                      <p className="text-xs text-ink-muted leading-relaxed">{rule.explanation}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/60">
                      {rule.examples.map((ex) => (
                        <button
                          key={ex.fr}
                          type="button"
                          onClick={() =>
                            speakFrench(ex.fr, {
                              rate: state.tts.rate || 0.85,
                              voiceURI: state.tts.voiceURI,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-paper hover:bg-cobalt-soft border border-border px-2.5 py-1 text-xs cursor-pointer transition-colors"
                        >
                          <Volume2 className="w-3 h-3 text-cobalt" />
                          <span className="font-fr font-semibold text-ink">{ex.fr}</span>
                          <span className="text-[11px] text-ink-muted">{ex.zh}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
