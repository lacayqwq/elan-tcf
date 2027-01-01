import React, { useState } from 'react';
import { ArrowRight, Calendar, Check, Sparkles, Volume2 } from 'lucide-react';
import { StartLevel } from '../../types';
import { useApp } from '../../context/AppContext';
import { speakFrench, stopSpeaking } from '../../utils/tts';
import { getLocalDateStr } from '../../utils/storage';

const START_LEVELS: { id: StartLevel; title: string; badge?: string; desc: string }[] = [
  {
    id: 'A0',
    title: 'A0 零基础',
    badge: '默认推荐',
    desc: '从 26 个字母、变音符号、拼读规则和第一句对话起步。',
  },
  {
    id: 'A1',
    title: 'A1 入门',
    desc: '已会读法语单词，直接开始冠词阴阳性、être/avoir 与基础句型。',
  },
  {
    id: 'A2',
    title: 'A2 基础',
    desc: '掌握基础日常表达，从复合过去时、未完成过去时与代词突破。',
  },
  {
    id: 'B1',
    title: 'B1 进阶',
    desc: '冲刺 TCF TP B2：聚焦关系代词、虚拟式与真题破题技巧。',
  },
];

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateStr(d);
}

export const OnboardingModal: React.FC = () => {
  const { state, completeOnboarding } = useApp();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [startLevel, setStartLevel] = useState<StartLevel>(state.startLevel || 'A0');
  const [targetDate, setTargetDate] = useState<string>(state.targetDate || '');
  const [newCardsPerDay, setNewCardsPerDay] = useState<number>(state.newCardsPerDay || 15);
  const [dailyGoalXp, setDailyGoalXp] = useState<number>(state.dailyGoalXp || 50);
  const [ttsRate, setTtsRate] = useState<number>(state.tts.rate || 0.85);
  const [playedSample, setPlayedSample] = useState(false);

  const handleFinish = () => {
    stopSpeaking();
    completeOnboarding({
      startLevel,
      targetDate,
      newCardsPerDay,
      dailyGoalXp,
      ttsRate,
    });
  };

  const handleSkip = () => {
    stopSpeaking();
    completeOnboarding({
      startLevel: 'A0',
      targetDate: '',
      newCardsPerDay: 15,
      dailyGoalXp: 50,
      ttsRate: 0.85,
    });
  };

  const testVoice = (rate: number) => {
    setTtsRate(rate);
    setPlayedSample(true);
    speakFrench('Bonjour ! Bienvenue dans Élan TCF. Ensemble, nous allons atteindre le niveau B2.', {
      rate,
      voiceURI: state.tts.voiceURI,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] bg-card border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-fade-up">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-border/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cobalt text-white flex items-center justify-center relative">
              <span className="font-fr text-base font-bold leading-none">É</span>
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-terracotta" />
            </div>
            <div>
              <div className="text-sm font-bold text-ink">欢迎来到 Élan TCF</div>
              <div className="text-[11px] text-ink-muted">步骤 {step + 1} / 3 · 10 秒定制你的 B2 路线</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-medium text-ink-muted hover:text-ink px-2 py-1 cursor-pointer"
          >
            跳过
          </button>
        </div>

        {/* Step dots */}
        <div className="px-6 pt-3 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-cobalt' : 'bg-surface'
              }`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-ink">你现在的法语起点是？</h2>
                <p className="text-xs text-ink-muted mt-1">
                  默认零基础 A0 起步；无论选哪个起点，你依然可以随时自由浏览全部 18 课。
                </p>
              </div>
              <div className="space-y-2.5">
                {START_LEVELS.map((lvl) => {
                  const selected = startLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setStartLevel(lvl.id)}
                      className={`w-full text-left rounded-2xl border-2 p-4 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                        selected
                          ? 'bg-cobalt-soft border-cobalt'
                          : 'bg-paper border-border hover:border-cobalt/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink">{lvl.title}</span>
                          {lvl.badge && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-terracotta text-white">
                              {lvl.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted mt-1 leading-relaxed">{lvl.desc}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                          selected ? 'border-cobalt bg-cobalt text-white' : 'border-border'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-ink">设定你的备考节奏</h2>
                <p className="text-xs text-ink-muted mt-1">
                  我们将限制每日新词量，避免一打开就被几百张卡片压垮，后续随时可在「我的」调整。
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-terracotta" />
                  目标考试日期（可选）
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '90 天冲刺', val: addDaysIso(90) },
                    { label: '180 天稳步', val: addDaysIso(180) },
                    { label: '暂不确定', val: '' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setTargetDate(opt.val)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                        targetDate === opt.val
                          ? 'bg-cobalt text-white border-cobalt'
                          : 'bg-paper border-border text-ink-muted hover:text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-paper border border-border text-sm text-ink focus:outline-none focus:border-cobalt"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-ink">每日新词上限（SM-2 词卡）</div>
                <div className="grid grid-cols-4 gap-2">
                  {[10, 15, 20, 30].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNewCardsPerDay(n)}
                      className={`py-2.5 rounded-xl border-2 text-sm font-bold cursor-pointer transition-colors ${
                        newCardsPerDay === n
                          ? 'bg-cobalt-soft border-cobalt text-cobalt'
                          : 'bg-paper border-border text-ink-muted hover:text-ink'
                      }`}
                    >
                      {n} 词
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-ink">每日经验目标</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { xp: 30, label: '轻松 30 XP' },
                    { xp: 50, label: '推荐 50 XP' },
                    { xp: 80, label: '冲刺 80 XP' },
                  ].map((g) => (
                    <button
                      key={g.xp}
                      type="button"
                      onClick={() => setDailyGoalXp(g.xp)}
                      className={`py-2.5 rounded-xl border-2 text-xs font-bold cursor-pointer transition-colors ${
                        dailyGoalXp === g.xp
                          ? 'bg-cobalt-soft border-cobalt text-cobalt'
                          : 'bg-paper border-border text-ink-muted hover:text-ink'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-ink">试听法语发音与语速</h2>
                <p className="text-xs text-ink-muted mt-1">
                  应用内置法语朗读，无需配置 API 即可直接听字母、词卡和 CO 听力题。
                </p>
              </div>

              <div className="rounded-2xl bg-paper border border-border p-5 text-center space-y-3">
                <div className="font-fr text-lg font-bold text-ink">
                  « Bonjour ! Bienvenue dans Élan TCF. »
                </div>
                <div className="text-xs text-ink-muted">点击下方按钮试听不同语速</div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { rate: 0.75, label: '0.75x', sub: '零基础慢速' },
                    { rate: 0.85, label: '0.85x', sub: '标准推荐' },
                    { rate: 1.0, label: '1.00x', sub: '原速挑战' },
                  ].map((r) => (
                    <button
                      key={r.rate}
                      type="button"
                      onClick={() => testVoice(r.rate)}
                      className={`rounded-2xl border-2 p-3 text-center transition-all cursor-pointer ${
                        Math.abs(ttsRate - r.rate) < 0.01
                          ? 'bg-cobalt-soft border-cobalt text-cobalt'
                          : 'bg-card border-border text-ink hover:border-cobalt/40'
                      }`}
                    >
                      <Volume2 className="w-4 h-4 mx-auto mb-1" />
                      <div className="text-sm font-bold">{r.label}</div>
                      <div className="text-[10px] opacity-80">{r.sub}</div>
                    </button>
                  ))}
                </div>
                {playedSample && (
                  <p className="text-[11px] text-sage font-medium">
                    已将默认语速设为 {ttsRate.toFixed(2)}x。如无声音可在系统设置下载法语语音包。
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-terracotta-soft/75 border border-terracotta/25 p-3.5 text-xs text-ink leading-relaxed flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
                <span>
                  提示：已为你备好 <strong>18 节阶梯课</strong>、<strong>302 个高频词汇</strong>、<strong>24 个动词 × 6 时态</strong>、<strong>150 道 TCF TP 题库</strong>，以及全新的「听练」数字听写和影子跟读模块！
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 pb-safe bg-paper/70 border-t border-border flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2)}
              className="px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              上一步
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSkip}
              className="px-3 py-2.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              直接零基础开始
            </button>
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 0 | 1 | 2)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark cursor-pointer"
            >
              <span>下一步</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark shadow-sm cursor-pointer"
            >
              <span>开启学习之旅</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
