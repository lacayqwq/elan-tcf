import React, { useState } from 'react';
import { Square, Turtle, Volume2 } from 'lucide-react';
import { speakFrench, stopSpeaking } from '../../utils/tts';
import { useApp } from '../../context/AppContext';

interface AudioButtonProps {
  text: string;
  label?: string;
  showSlow?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'soft' | 'ghost';
  className?: string;
  onPlayed?: () => void;
  onEnded?: () => void;
  onError?: () => void;
  disabled?: boolean;
}

export const AudioButton: React.FC<AudioButtonProps> = ({
  text,
  label,
  showSlow = false,
  size = 'md',
  variant = 'soft',
  className = '',
  onPlayed,
  onEnded,
  onError,
  disabled = false,
}) => {
  const { state } = useApp();
  const [speakingMode, setSpeakingMode] = useState<'none' | 'normal' | 'slow'>('none');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePlay = (mode: 'normal' | 'slow', e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    if (speakingMode === mode) {
      stopSpeaking();
      setSpeakingMode('none');
      onEnded?.();
      return;
    }

    setErrorMsg(null);
    const rate = mode === 'slow' ? 0.68 : state.tts.rate || 0.85;
    setSpeakingMode(mode);
    const ok = speakFrench(text, {
      rate,
      voiceURI: state.tts.voiceURI,
      onStart: () => setSpeakingMode(mode),
      onEnd: () => {
        setSpeakingMode('none');
        onEnded?.();
      },
      onError: (msg) => {
        setSpeakingMode('none');
        setErrorMsg(msg);
        onError?.();
      },
    });
    if (ok) {
      onPlayed?.();
    } else {
      setSpeakingMode('none');
      onError?.();
    }
  };

  const sizeClass =
    size === 'sm'
      ? 'h-8 px-2.5 text-xs gap-1'
      : size === 'lg'
        ? 'h-12 px-5 text-base gap-2'
        : 'h-9 px-3.5 text-sm gap-1.5';

  const variantClass =
    variant === 'primary'
      ? 'bg-cobalt text-white hover:bg-cobalt-dark shadow-sm'
      : variant === 'ghost'
        ? 'bg-transparent text-cobalt hover:bg-cobalt-soft'
        : 'bg-cobalt-soft text-cobalt hover:bg-cobalt/15 border border-cobalt/15';

  return (
    <div className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => handlePlay('normal', e)}
        className={`inline-flex items-center justify-center rounded-full font-medium transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${sizeClass} ${variantClass} ${
          speakingMode === 'normal' ? 'speaking-pulse' : ''
        }`}
        aria-label={label || '朗读法语'}
        title="点击朗读"
      >
        {speakingMode === 'normal' ? (
          <Square className={size === 'sm' ? 'w-3 h-3 fill-current' : 'w-3.5 h-3.5 fill-current'} />
        ) : (
          <Volume2 className={size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
        )}
        {label ? <span>{label}</span> : size !== 'sm' ? <span>朗读</span> : null}
      </button>

      {showSlow && (
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => handlePlay('slow', e)}
          className={`inline-flex items-center justify-center rounded-full font-medium transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
            size === 'sm' ? 'h-8 px-2 text-xs gap-1' : 'h-9 px-3 text-xs gap-1'
          } bg-surface text-ink-muted hover:text-ink border border-border ${
            speakingMode === 'slow' ? 'speaking-pulse text-cobalt border-cobalt/40' : ''
          }`}
          title="慢速朗读 (0.68x)"
        >
          <Turtle className="w-3.5 h-3.5" />
          <span>慢速</span>
        </button>
      )}

      {errorMsg && <span className="text-[11px] text-terracotta ml-1">{errorMsg}</span>}
    </div>
  );
};
