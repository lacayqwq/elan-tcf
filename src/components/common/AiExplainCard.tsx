import React, { useState } from 'react';
import { Loader2, Settings, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { explainWithAi, isAiReady } from '../../utils/aiClient';

interface AiExplainCardProps {
  prompt: string;
  displayFr?: string;
  userAnswer?: string;
  correctAnswer: string;
  explanation?: string;
  section?: string;
  onOpenSettings?: () => void;
}

export const AiExplainCard: React.FC<AiExplainCardProps> = ({
  prompt,
  displayFr,
  userAnswer,
  correctAnswer,
  explanation,
  section,
  onOpenSettings,
}) => {
  const { state } = useApp();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  const ready = isAiReady(state.ai);

  const handleClick = async () => {
    if (!ready) {
      setShowHint(true);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await explainWithAi(
      { prompt, displayFr, userAnswer, correctAnswer, explanation, section },
      state.ai
    );
    setLoading(false);
    if (res.ok) setResult(res.text);
    else setError(res.error);
  };

  if (result) {
    return (
      <div className="mt-3 rounded-xl bg-cobalt-soft/80 border border-cobalt/20 p-3.5 text-sm leading-relaxed text-ink animate-fade-up">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-cobalt mb-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI 法语导师深度解析</span>
        </div>
        <div className="whitespace-pre-wrap">{result}</div>
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium bg-surface hover:bg-cobalt-soft text-cobalt border border-border hover:border-cobalt/25 transition-colors cursor-pointer disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Sparkles className="w-3.5 h-3.5" />
        )}
        <span>{loading ? '正在请教 AI 导师…' : 'AI 导师深挖解析'}</span>
      </button>

      {showHint && !ready && (
        <div className="mt-2 rounded-xl bg-gold-soft border border-gold/25 px-3 py-2 text-xs text-ink flex flex-wrap items-center justify-between gap-2">
          <span>该功能为可选增强：填写 OpenAI / DeepSeek 等 API Key 即可解锁。</span>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 font-semibold text-cobalt hover:underline cursor-pointer"
            >
              <Settings className="w-3 h-3" />
              去设置
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-terracotta">{error}</p>}
    </div>
  );
};
