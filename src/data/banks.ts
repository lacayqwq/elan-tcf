import { TcfQuestion, VocabWord } from '../types';
import { TCF_QUESTIONS } from './tcfQuestions';
import { TCF_QUESTIONS_CO2 } from './tcfQuestionsCO2';
import { TCF_QUESTIONS_MSL2 } from './tcfQuestionsMSL2';
import { TCF_QUESTIONS_CE2 } from './tcfQuestionsCE2';
import { VOCABULARY } from './vocabulary';
import { VOCABULARY_2 } from './vocabulary2';

/** Full TCF question bank (original 60 + expansion packs). */
export const ALL_TCF_QUESTIONS: TcfQuestion[] = [
  ...TCF_QUESTIONS,
  ...TCF_QUESTIONS_CO2,
  ...TCF_QUESTIONS_MSL2,
  ...TCF_QUESTIONS_CE2,
];

/** Full vocabulary bank (original + expansion), de-duplicated by French headword. */
export const ALL_VOCABULARY: VocabWord[] = (() => {
  const seen = new Set<string>();
  const out: VocabWord[] = [];
  for (const w of [...VOCABULARY, ...VOCABULARY_2]) {
    const key = w.french.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
})();

const LEVEL_ORDER: Record<string, number> = { A0: 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

/** Vocabulary sorted from easiest to hardest, used for introducing new cards. */
export const VOCAB_BY_DIFFICULTY: VocabWord[] = [...ALL_VOCABULARY].sort(
  (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]
);

export function formatVocabHeadword(w: Pick<VocabWord, 'article' | 'french'>): string {
  if (!w.article) return w.french;
  const art = w.article.trim();
  if (art.endsWith("'") || art.endsWith('’')) return `${art.replace("'", '’')}${w.french}`;
  return `${art} ${w.french}`;
}
