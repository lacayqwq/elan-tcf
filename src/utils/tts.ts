export interface FrenchVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  isFrFr: boolean;
}

const PREFERRED_VOICE_HINTS = [
  'thomas',
  'amélie',
  'amelie',
  'audrey',
  'aurelie',
  'aurélie',
  'google français',
  'microsoft denise',
  'microsoft henri',
  'siri',
  'enhanced',
  'premium',
];

let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtterance: SpeechSynthesisUtterance | null = null;
const listeners = new Set<() => void>();

function refreshVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  cachedVoices = window.speechSynthesis.getVoices() || [];
  listeners.forEach((cb) => cb());
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

export function subscribeVoices(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

function scoreVoice(voice: SpeechSynthesisVoice): number {
  let score = 0;
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();
  if (lang === 'fr-fr' || lang === 'fr_fr') score += 50;
  else if (lang.startsWith('fr')) score += 30;
  if (PREFERRED_VOICE_HINTS.some((hint) => name.includes(hint))) score += 20;
  if (voice.localService) score += 5;
  return score;
}

export function getFrenchVoices(): FrenchVoiceOption[] {
  if (!isTtsSupported()) return [];
  const all = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices() || [];
  return all
    .filter((v) => v.lang.toLowerCase().startsWith('fr'))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a))
    .map((v) => ({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      isFrFr: v.lang.toLowerCase().startsWith('fr-fr') || v.lang.toLowerCase().startsWith('fr_fr'),
    }));
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  activeUtterance = null;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export interface SpeakOptions {
  rate?: number;
  voiceURI?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: string) => void;
}

export function speakFrench(text: string, options: SpeakOptions = {}): boolean {
  if (!isTtsSupported()) {
    options.onError?.('当前浏览器不支持内置语音朗读');
    return false;
  }

  const cleaned = text.trim();
  if (!cleaned) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleaned);
    activeUtterance = utterance;
    utterance.lang = 'fr-FR';
    utterance.rate = Math.min(1.3, Math.max(0.55, options.rate ?? 0.85));
    utterance.pitch = 1;

    const all = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices() || [];
    const selected = options.voiceURI
      ? all.find((v) => v.voiceURI === options.voiceURI)
      : undefined;

    if (selected) {
      utterance.voice = selected;
      utterance.lang = selected.lang;
    } else {
      const frBest = all
        .filter((v) => v.lang.toLowerCase().startsWith('fr'))
        .sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
      if (frBest) {
        utterance.voice = frBest;
        utterance.lang = frBest.lang;
      }
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => {
      if (activeUtterance === utterance) activeUtterance = null;
      options.onEnd?.();
    };
    utterance.onerror = (ev) => {
      if (activeUtterance === utterance) activeUtterance = null;
      // 'canceled' and 'interrupted' happen normally when user replays or navigates away
      if (ev.error === 'canceled' || ev.error === 'interrupted') {
        options.onEnd?.();
        return;
      }
      options.onError?.('语音播放失败，请检查系统法语语音包设置');
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    activeUtterance = null;
    options.onError?.('语音播放出现异常');
    return false;
  }
}
