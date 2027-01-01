import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Compass,
  Download,
  Loader2,
  Monitor,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CURRICULUM } from '../../data/curriculum';
import { ALL_VOCABULARY } from '../../data/banks';
import { FrenchVoiceOption, getFrenchVoices, isTtsSupported, speakFrench, subscribeVoices } from '../../utils/tts';
import { AI_PRESETS, callAiChat } from '../../utils/aiClient';
import { AiSettings, TcfSection, ThemeMode } from '../../types';
import { SECTION_META } from '../../utils/tcfScoring';
import { buildStudyPlan } from '../../utils/studyPlan';
import { ActivityHeatmap } from './ActivityHeatmap';
import { ScoreTrendChart } from './ScoreTrendChart';

export const ProfileView: React.FC = () => {
  const {
    state,
    estimatedCefr,
    estimatedTcfScore,
    masteredVocabCount,
    updateTtsSettings,
    updateAiSettings,
    updateTargetDate,
    updateDailyGoalXp,
    updateNewCardsPerDay,
    updateTheme,
    reopenOnboarding,
    exportData,
    importData,
    resetAllData,
  } = useApp();

  const [voices, setVoices] = useState<FrenchVoiceOption[]>(() => getFrenchVoices());
  const [aiTestLoading, setAiTestLoading] = useState(false);
  const [aiTestStatus, setAiTestStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setVoices(getFrenchVoices());
    return subscribeVoices(() => setVoices(getFrenchVoices()));
  }, []);

  const plan = buildStudyPlan(state, CURRICULUM.length, ALL_VOCABULARY.length, estimatedTcfScore);

  const daysLeft = state.targetDate
    ? Math.ceil((new Date(`${state.targetDate}T00:00:00`).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;

  const sectionAccuracy = (['CO', 'MSL', 'CE'] as TcfSection[]).map((sec) => {
    let correct = 0;
    let total = 0;
    state.examHistory.forEach((h) => {
      const s = h.sectionScores.find((x) => x.section === sec);
      if (s) {
        correct += s.correct;
        total += s.total;
      }
    });
    return {
      section: sec,
      label: SECTION_META[sec].label,
      correct,
      total,
      pct: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  });

  const handleTestVoice = () => {
    speakFrench('Bonjour et bienvenue dans Élan TCF ! Bon courage pour le niveau B2.', {
      rate: state.tts.rate,
      voiceURI: state.tts.voiceURI,
    });
  };

  const handleSelectPreset = (provider: Exclude<AiSettings['provider'], 'custom'>) => {
    const p = AI_PRESETS[provider];
    updateAiSettings({
      provider,
      baseUrl: p.baseUrl,
      model: p.model,
    });
    setAiTestStatus(null);
  };

  const handleTestAi = async () => {
    setAiTestLoading(true);
    setAiTestStatus(null);
    const res = await callAiChat(
      [{ role: 'user', content: '请用法语简单说一句鼓励学习者的话（不超过12词），并附中文。' }],
      { ...state.ai, enabled: true }
    );
    setAiTestLoading(false);
    if (res.ok) {
      setAiTestStatus({ ok: true, msg: `连接成功！AI 回复：${res.text}` });
    } else {
      setAiTestStatus({ ok: false, msg: res.error });
    }
  };

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elan-tcf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg({ ok: true, msg: '学习记录已导出为 JSON 文件。' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importData(text);
      if (res.ok) setBackupMsg({ ok: true, msg: '备份已成功导入！进度已恢复。' });
      else setBackupMsg({ ok: false, msg: res.error });
    } catch {
      setBackupMsg({ ok: false, msg: '读取文件失败，请重试。' });
    }
    e.target.value = '';
  };

  const applyRecommendedPace = () => {
    updateNewCardsPerDay(plan.recommendedNewCardsPerDay);
    setBackupMsg({ ok: true, msg: `已将每日新词上限同步为推荐值：${plan.recommendedNewCardsPerDay} 词/天。` });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-ink">学习统计与设置</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            所有进度保存在当前浏览器本地（离线可用），随时可导出 JSON 备份。
          </p>
        </div>
        <button
          type="button"
          onClick={reopenOnboarding}
          className="inline-flex items-center gap-1.5 rounded-xl bg-surface hover:bg-cobalt-soft hover:text-cobalt border border-border px-3 py-2 text-xs font-semibold cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          重新打开新手引导
        </button>
      </div>

      {/* Overview Stats */}
      <section className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-ink-muted">当前综合估分（目标 B2：400–499）</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold text-cobalt">{estimatedTcfScore}</span>
              <span className="text-sm text-ink-muted">/ 699</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                {estimatedCefr}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-paper border border-border px-3.5 py-2.5">
            <Calendar className="w-4 h-4 text-terracotta shrink-0" />
            <div>
              <label htmlFor="target-date" className="block text-[10px] font-semibold text-ink-muted">
                目标考试日期
              </label>
              <input
                id="target-date"
                type="date"
                value={state.targetDate}
                onChange={(e) => updateTargetDate(e.target.value)}
                className="text-xs font-bold text-ink bg-transparent focus:outline-none"
              />
            </div>
            {daysLeft !== null && (
              <span className="ml-2 text-xs font-bold text-terracotta">
                {daysLeft > 0 ? `剩 ${daysLeft} 天` : daysLeft === 0 ? '就是今天！' : '已过期'}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-paper border border-border p-3.5">
            <div className="text-xs text-ink-muted">已完成课程</div>
            <div className="text-xl font-bold text-ink mt-1">
              {state.completedLessons.length}/{CURRICULUM.length}
            </div>
          </div>
          <div className="rounded-2xl bg-paper border border-border p-3.5">
            <div className="text-xs text-ink-muted">已掌握词汇</div>
            <div className="text-xl font-bold text-sage mt-1">
              {masteredVocabCount}/{ALL_VOCABULARY.length}
            </div>
          </div>
          <div className="rounded-2xl bg-paper border border-border p-3.5">
            <div className="text-xs text-ink-muted">累计经验 XP</div>
            <div className="text-xl font-bold text-cobalt mt-1">{state.xp}</div>
          </div>
          <div className="rounded-2xl bg-paper border border-border p-3.5">
            <div className="text-xs text-ink-muted">连续打卡</div>
            <div className="text-xl font-bold text-gold mt-1">{state.streakDays} 天</div>
          </div>
        </div>

        {/* Section accuracy */}
        <div className="space-y-2.5 pt-1">
          <div className="text-xs font-bold text-ink-muted">TCF 三科历史正确率</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {sectionAccuracy.map((s) => (
              <div key={s.section} className="rounded-xl bg-paper border border-border p-3">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-ink">
                    {s.section} · {s.label}
                  </span>
                  <span className="font-semibold text-cobalt">
                    {s.total > 0 ? `${s.pct}%` : '暂无'}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cobalt transition-all"
                    style={{ width: `${s.pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-ink-muted mt-1">
                  累计答对 {s.correct}/{s.total}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Daily goals */}
        <div className="space-y-3 pt-2 border-t border-border/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">每日经验目标（XP）</span>
            <div className="flex gap-1.5">
              {[30, 50, 80, 120].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateDailyGoalXp(g)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    state.dailyGoalXp === g
                      ? 'bg-cobalt text-white border-cobalt'
                      : 'bg-paper border-border text-ink-muted hover:text-ink'
                  }`}
                >
                  {g} XP
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">每日新词上限（SM-2）</span>
            <div className="flex gap-1.5">
              {[10, 15, 20, 30].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateNewCardsPerDay(n)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    state.newCardsPerDay === n
                      ? 'bg-cobalt text-white border-cobalt'
                      : 'bg-paper border-border text-ink-muted hover:text-ink'
                  }`}
                >
                  {n} 词
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Smart Study Plan */}
      <section className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-terracotta-soft text-terracotta">
                {plan.phaseLabel}
              </span>
              <h2 className="text-base font-bold text-ink">智能备考节奏规划</h2>
            </div>
            <p className="text-xs text-ink-muted mt-1">
              {plan.isDefaultHorizon
                ? '未设置考试日期，暂按 90 天备考周期估算。'
                : `距离目标考试日还剩 ${plan.daysLeft} 天。`}
            </p>
          </div>
          <button
            type="button"
            onClick={applyRecommendedPace}
            className="text-xs font-semibold text-cobalt hover:underline cursor-pointer"
          >
            套用推荐词量 ({plan.recommendedNewCardsPerDay}/天)
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-2xl bg-paper border border-border p-3">
            <div className="text-[11px] text-ink-muted">建议每日投入</div>
            <div className="text-lg font-bold text-ink mt-0.5">{plan.recommendedDailyMinutes} 分钟</div>
          </div>
          <div className="rounded-2xl bg-paper border border-border p-3">
            <div className="text-[11px] text-ink-muted">每周新课</div>
            <div className="text-lg font-bold text-cobalt mt-0.5">{plan.recommendedLessonsPerWeek} 节</div>
          </div>
          <div className="rounded-2xl bg-paper border border-border p-3">
            <div className="text-[11px] text-ink-muted">每日新词</div>
            <div className="text-lg font-bold text-sage mt-0.5">{plan.recommendedNewCardsPerDay} 词</div>
          </div>
          <div className="rounded-2xl bg-paper border border-border p-3">
            <div className="text-[11px] text-ink-muted">每周模考</div>
            <div className="text-lg font-bold text-terracotta mt-0.5">{plan.recommendedWeeklyMocks} 次</div>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-ink bg-paper border border-border rounded-xl px-3.5 py-2.5">
          {plan.actionSummary}
        </p>
      </section>

      {/* Activity Heatmap & Score Trend */}
      <ActivityHeatmap activityLog={state.activityLog} />
      <ScoreTrendChart history={state.examHistory} />

      {/* Theme Mode Selector */}
      <section className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">外观主题</h2>
          <p className="text-xs text-ink-muted mt-0.5">支持浅色、深色以及自动跟随系统外观。</p>
        </div>
        <div className="inline-flex rounded-xl bg-surface p-1 border border-border">
          {(
            [
              { id: 'system' as ThemeMode, label: '跟随系统', Icon: Monitor },
              { id: 'light' as ThemeMode, label: '浅色', Icon: Sun },
              { id: 'dark' as ThemeMode, label: '深色', Icon: Moon },
            ]
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => updateTheme(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                state.theme === id ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* French TTS Settings */}
      <section className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cobalt-soft text-cobalt flex items-center justify-center">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">法语发音朗读设置 (TTS)</h2>
              <p className="text-xs text-ink-muted">默认使用浏览器/系统内置法语语音，零配置离线可用。</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleTestVoice}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-cobalt-soft text-cobalt text-xs font-semibold hover:bg-cobalt hover:text-white transition-colors cursor-pointer"
          >
            试听法语
          </button>
        </div>

        {!isTtsSupported() ? (
          <div className="rounded-xl bg-terracotta-soft border border-terracotta/25 p-3 text-xs text-terracotta">
            当前浏览器暂不支持 Web Speech API 语音朗读，建议使用最新版 Chrome / Safari / Edge。
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                选择法语语音（已检测到 {voices.length} 个 fr-* 语音）
              </label>
              <select
                value={state.tts.voiceURI}
                onChange={(e) => updateTtsSettings({ voiceURI: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-paper border border-border text-sm text-ink focus:outline-none focus:border-cobalt"
              >
                <option value="">自动优选最佳法语语音（推荐）</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang}){v.isFrFr ? ' ★' : ''}
                  </option>
                ))}
              </select>
              {voices.length === 0 && (
                <p className="text-[11px] text-gold mt-1.5">
                  未检测到本地法语语音包，浏览器仍会尝试默认朗读。在 macOS/iOS 可前往「系统设置 → 辅助功能 → 朗读内容 → 下载法语声音（如 Thomas / Amélie）」获得更自然发音。
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-ink-muted">默认语速（零基础推荐 0.80–0.90）</span>
                <span className="font-mono font-bold text-cobalt">{state.tts.rate.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.15}
                step={0.05}
                value={state.tts.rate}
                onChange={(e) => updateTtsSettings({ rate: Number(e.target.value) })}
                className="w-full accent-cobalt cursor-pointer"
              />
            </div>
          </div>
        )}
      </section>

      {/* Optional AI Tutor Settings */}
      <section className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-terracotta-soft text-terracotta flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">AI 导师增强设置（可选）</h2>
              <p className="text-xs text-ink-muted">
                不配置也能完整使用全部课程、词卡与模考；填入 Key 可解锁 AI 错题精讲与实时答疑。
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={state.ai.enabled}
              onChange={(e) => updateAiSettings({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-surface peer-focus:outline-none rounded-full peer peer-checked:bg-cobalt after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border after:border-border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(AI_PRESETS) as Exclude<AiSettings['provider'], 'custom'>[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSelectPreset(p)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                state.ai.provider === p
                  ? 'bg-ink text-white border-ink'
                  : 'bg-paper border-border text-ink-muted hover:text-ink'
              }`}
            >
              {AI_PRESETS[p].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => updateAiSettings({ provider: 'custom' })}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              state.ai.provider === 'custom'
                ? 'bg-ink text-white border-ink'
                : 'bg-paper border-border text-ink-muted hover:text-ink'
            }`}
          >
            自定义兼容接口
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">Base URL</label>
            <input
              type="url"
              value={state.ai.baseUrl}
              onChange={(e) => updateAiSettings({ baseUrl: e.target.value })}
              placeholder="https://api.deepseek.com/v1"
              className="w-full h-10 px-3 rounded-xl bg-paper border border-border text-sm text-ink focus:outline-none focus:border-cobalt"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1">Model 模型名</label>
            <input
              type="text"
              value={state.ai.model}
              onChange={(e) => updateAiSettings({ model: e.target.value })}
              placeholder="deepseek-chat"
              className="w-full h-10 px-3 rounded-xl bg-paper border border-border text-sm text-ink focus:outline-none focus:border-cobalt"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-ink-muted mb-1">
              API Key（仅存储在本机浏览器 localStorage，不会上传至任何第三方服务器）
            </label>
            <input
              type="password"
              value={state.ai.apiKey}
              onChange={(e) => updateAiSettings({ apiKey: e.target.value })}
              placeholder="sk-..."
              className="w-full h-10 px-3 rounded-xl bg-paper border border-border text-sm text-ink focus:outline-none focus:border-cobalt"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={aiTestLoading || !state.ai.apiKey.trim()}
            onClick={handleTestAi}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cobalt text-white px-4 py-2 text-xs font-semibold hover:bg-cobalt-dark disabled:opacity-45 cursor-pointer"
          >
            {aiTestLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>测试 AI 连接</span>
          </button>
          {aiTestStatus && (
            <span
              className={`text-xs flex items-center gap-1 ${
                aiTestStatus.ok ? 'text-sage' : 'text-terracotta'
              }`}
            >
              {aiTestStatus.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              {aiTestStatus.msg}
            </span>
          )}
        </div>
      </section>

      {/* Data Backup & Reset */}
      <section className="rounded-3xl bg-card border border-border p-5 md:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-ink">数据备份与重置</h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface hover:bg-cobalt-soft hover:text-cobalt border border-border px-4 py-2.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            导出学习备份 (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface hover:bg-cobalt-soft hover:text-cobalt border border-border px-4 py-2.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4" />
            导入备份恢复
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-terracotta-soft text-terracotta border border-terracotta/25 px-4 py-2.5 text-xs font-semibold hover:bg-terracotta hover:text-white cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            清空并重置进度
          </button>
        </div>

        {backupMsg && (
          <p className={`text-xs ${backupMsg.ok ? 'text-sage' : 'text-terracotta'}`}>
            {backupMsg.msg}
          </p>
        )}
      </section>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-card border border-border p-6 shadow-xl space-y-4 animate-fade-up">
            <h3 className="text-lg font-bold text-ink">确认重置所有进度？</h3>
            <p className="text-sm text-ink-muted leading-relaxed">
              这将清空课程记录、SM-2 词卡记忆进度、听练统计、模考历史和错题本，回到零基础 A0 初始状态。建议先导出备份。
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium text-ink cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setShowResetConfirm(false);
                  setBackupMsg({ ok: true, msg: '已重置为默认零基础 A0 初始状态。' });
                }}
                className="flex-1 py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold cursor-pointer"
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
