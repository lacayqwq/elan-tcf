import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Play,
  Repeat,
  Square,
} from 'lucide-react';
import { CefrLevel } from '../../types';
import { ALL_TCF_QUESTIONS } from '../../data/banks';
import { useApp } from '../../context/AppContext';
import { speakFrench, stopSpeaking } from '../../utils/tts';
import { diffFrenchText, DiffResult } from '../../utils/textDiff';

const LEVEL_FILTERS: ('ALL' | Exclude<CefrLevel, 'A0'>)[] = ['ALL', 'A1', 'A2', 'B1', 'B2'];

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRecLike) | null;
}

export const ShadowingDrill: React.FC = () => {
  const { state, recordShadowingResult } = useApp();
  const [level, setLevel] = useState<'ALL' | Exclude<CefrLevel, 'A0'>>('A1');
  const [idx, setIdx] = useState(0);
  const [rate, setRate] = useState(0.85);
  const [loopOn, setLoopOn] = useState(false);
  const [hideText, setHideText] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recognized, setRecognized] = useState<string>('');
  const [diff, setDiff] = useState<DiffResult | null>(null);
  const [recError, setRecError] = useState<string | null>(null);
  const [completedThis, setCompletedThis] = useState(false);

  const loopRef = useRef(loopOn);
  loopRef.current = loopOn;
  const recRef = useRef<SpeechRecLike | null>(null);

  const sentences = useMemo(() => {
    const qs = ALL_TCF_QUESTIONS.filter(
      (q) => q.section === 'CO' && q.audioScript && (level === 'ALL' || q.level === level)
    );
    const out: { id: string; level: string; scenario?: string; text: string }[] = [];
    for (const q of qs) {
      const parts = (q.audioScript || '')
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 12);
      parts.slice(0, 2).forEach((text, i) => {
        out.push({ id: `${q.id}-${i}`, level: q.level, scenario: q.scenario, text });
      });
    }
    return out;
  }, [level]);

  const current = sentences[idx % Math.max(1, sentences.length)];
  const srSupported = typeof window !== 'undefined' && Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      loopRef.current = false;
      stopSpeaking();
      recRef.current?.stop();
    };
  }, []);

  const playSentence = (onceOnly = false) => {
    if (!current) return;
    setPlaying(true);
    speakFrench(current.text, {
      rate,
      voiceURI: state.tts.voiceURI,
      onEnd: () => {
        if (!onceOnly && loopRef.current) {
          window.setTimeout(() => {
            if (loopRef.current) playSentence(false);
            else setPlaying(false);
          }, 800);
        } else {
          setPlaying(false);
        }
      },
      onError: () => setPlaying(false),
    });
  };

  const togglePlay = () => {
    if (playing) {
      loopRef.current = false;
      setLoopOn(false);
      stopSpeaking();
      setPlaying(false);
    } else {
      playSentence(false);
    }
  };

  const toggleRecord = () => {
    setRecError(null);
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setRecError('当前浏览器不支持语音识别，你可以直接大声跟读并点击「已跟读完成」。');
      return;
    }
    stopSpeaking();
    setPlaying(false);
    try {
      const rec = new Ctor();
      rec.lang = 'fr-FR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setRecognized(transcript);
        if (current && transcript) {
          setDiff(diffFrenchText(current.text, transcript));
          if (!completedThis) {
            setCompletedThis(true);
            recordShadowingResult();
          }
        }
      };
      rec.onerror = () => {
        setRecording(false);
        setRecError('未能识别语音（请确认已允许麦克风权限），也可以手动打卡。');
      };
      rec.onend = () => setRecording(false);
      recRef.current = rec;
      setRecording(true);
      rec.start();
    } catch {
      setRecording(false);
      setRecError('启动麦克风失败，建议使用 Chrome/Safari 或手动打卡跟读。');
    }
  };

  const markShadowed = () => {
    if (!completedThis) {
      setCompletedThis(true);
      recordShadowingResult();
    }
  };

  const goNext = () => {
    loopRef.current = false;
    stopSpeaking();
    recRef.current?.stop();
    setPlaying(false);
    setRecording(false);
    setRecognized('');
    setDiff(null);
    setRecError(null);
    setCompletedThis(false);
    setIdx((i) => (i + 1) % Math.max(1, sentences.length));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {LEVEL_FILTERS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                loopRef.current = false;
                stopSpeaking();
                setPlaying(false);
                setLevel(lvl);
                setIdx(0);
                setDiff(null);
                setRecognized('');
                setCompletedThis(false);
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
          累计跟读 <strong className="text-sage">{state.listeningStats.shadowingDone}</strong> 句
        </span>
      </div>

      {current && (
        <div className="rounded-3xl bg-card border border-border p-5 md:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                {current.level}
              </span>
              {current.scenario && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface text-ink-muted">
                  {current.scenario}
                </span>
              )}
              <span className="text-xs text-ink-muted">
                {(idx % sentences.length) + 1}/{sentences.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHideText((h) => !h)}
                className="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink border border-border cursor-pointer"
              >
                {hideText ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{hideText ? '显示原文' : '盲听遮挡'}</span>
              </button>
              <button
                type="button"
                onClick={() => setLoopOn((l) => !l)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                  loopOn
                    ? 'bg-cobalt-soft border-cobalt text-cobalt'
                    : 'bg-surface border-border text-ink-muted hover:text-ink'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>单句循环</span>
              </button>
            </div>
          </div>

          <div
            className={`rounded-2xl bg-paper border border-border p-5 md:p-6 text-center transition-all ${
              hideText ? 'select-none' : ''
            }`}
          >
            <p
              className={`font-fr text-xl md:text-2xl font-bold text-ink leading-relaxed transition-all ${
                hideText ? 'blur-md opacity-40' : ''
              }`}
            >
              {current.text}
            </p>
            {hideText && (
              <p className="text-xs text-ink-muted mt-2">已开启盲听遮挡，点击右上角「显示原文」核对</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <div className="inline-flex rounded-xl bg-surface p-1 border border-border text-xs font-semibold">
              {[0.75, 0.85, 1.0].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRate(r)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    rate === r ? 'bg-card text-cobalt shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={togglePlay}
              className={`inline-flex items-center gap-2 rounded-full bg-cobalt text-white px-6 py-3 text-sm font-bold hover:bg-cobalt-dark cursor-pointer ${
                playing ? 'speaking-pulse' : ''
              }`}
            >
              {playing ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{playing ? '停止示范' : '听示范朗读'}</span>
            </button>

            {srSupported && (
              <button
                type="button"
                onClick={toggleRecord}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold border-2 cursor-pointer transition-colors ${
                  recording
                    ? 'bg-terracotta text-white border-terracotta speaking-pulse'
                    : 'bg-terracotta-soft text-terracotta border-terracotta/30 hover:bg-terracotta hover:text-white'
                }`}
              >
                {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{recording ? '停止录音' : '法语跟读评测'}</span>
              </button>
            )}
          </div>

          {recError && <p className="text-xs text-center text-terracotta">{recError}</p>}

          {recognized && diff && (
            <div className="rounded-2xl bg-paper border border-border p-4 space-y-2 animate-fade-up">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-ink">识别结果对比</span>
                <span className={`font-bold ${diff.accuracyPct >= 75 ? 'text-sage' : 'text-gold'}`}>
                  匹配度 {diff.accuracyPct}%
                </span>
              </div>
              <p className="font-fr text-sm text-ink-muted">“{recognized}”</p>
              <div className="flex flex-wrap gap-1.5 font-fr text-sm">
                {diff.tokens.map((t, i) => (
                  <span
                    key={i}
                    className={`px-2 py-0.5 rounded border ${
                      t.status === 'exact' || t.status === 'accent_warn'
                        ? 'bg-sage-soft border-sage/30 text-sage'
                        : 'bg-terracotta-soft border-terracotta/30 text-terracotta'
                    }`}
                  >
                    {t.expected}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border/70">
            <button
              type="button"
              onClick={markShadowed}
              disabled={completedThis}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold border cursor-pointer ${
                completedThis
                  ? 'bg-sage-soft text-sage border-sage/30 cursor-default'
                  : 'bg-surface text-ink border-border hover:bg-sage-soft hover:text-sage hover:border-sage/30'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{completedThis ? '已跟读打卡 (+4 XP)' : '已跟读完成'}</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cobalt text-white px-5 py-2.5 text-sm font-semibold hover:bg-cobalt-dark cursor-pointer"
            >
              <span>下一句</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
