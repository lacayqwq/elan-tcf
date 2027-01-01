export type DiffStatus = 'exact' | 'accent_warn' | 'wrong' | 'missing';

export interface WordDiffToken {
  expected: string;
  actual?: string;
  status: DiffStatus;
}

export interface DiffResult {
  tokens: WordDiffToken[];
  accuracyPct: number;
  exactCount: number;
  accentWarnCount: number;
  totalCount: number;
}

export function normalizeApostrophe(text: string): string {
  return text.replace(/[’‘`]/g, "'");
}

export function stripDiacritics(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae')
    .replace(/Æ/g, 'AE');
}

export function tokenizeFrench(text: string): string[] {
  return normalizeApostrophe(text)
    .replace(/[.,!?;:«»"()—–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

function cleanCompare(word: string): string {
  return normalizeApostrophe(word).toLowerCase().trim();
}

/**
 * Word-level alignment using LCS so skipped words don't shift every subsequent token to "wrong".
 */
export function diffFrenchText(expectedText: string, actualText: string): DiffResult {
  const exp = tokenizeFrench(expectedText);
  const act = tokenizeFrench(actualText);

  if (exp.length === 0) {
    return { tokens: [], accuracyPct: 100, exactCount: 0, accentWarnCount: 0, totalCount: 0 };
  }

  const m = exp.length;
  const n = act.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  const isWeakMatch = (a: string, b: string) =>
    stripDiacritics(cleanCompare(a)) === stripDiacritics(cleanCompare(b));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (isWeakMatch(exp[i - 1], act[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack LCS matched indices
  const matchedPairs = new Map<number, number>();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (isWeakMatch(exp[i - 1], act[j - 1])) {
      matchedPairs.set(i - 1, j - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const tokens: WordDiffToken[] = [];
  let exactCount = 0;
  let accentWarnCount = 0;
  let lastMatchedActIdx = -1;

  for (let ei = 0; ei < m; ei++) {
    const matchedAi = matchedPairs.get(ei);
    if (matchedAi !== undefined) {
      const eWord = exp[ei];
      const aWord = act[matchedAi];
      if (cleanCompare(eWord) === cleanCompare(aWord)) {
        tokens.push({ expected: eWord, actual: aWord, status: 'exact' });
        exactCount++;
      } else {
        tokens.push({ expected: eWord, actual: aWord, status: 'accent_warn' });
        accentWarnCount++;
      }
      lastMatchedActIdx = matchedAi;
    } else {
      // Check if an unmatched actual token sits immediately after the previous match
      const nextActIdx = lastMatchedActIdx + 1;
      if (nextActIdx < n && !Array.from(matchedPairs.values()).includes(nextActIdx)) {
        tokens.push({ expected: exp[ei], actual: act[nextActIdx], status: 'wrong' });
        lastMatchedActIdx = nextActIdx;
      } else {
        tokens.push({ expected: exp[ei], status: 'missing' });
      }
    }
  }

  const weighted = exactCount + accentWarnCount * 0.7;
  const accuracyPct = Math.round((weighted / m) * 100);

  return {
    tokens,
    accuracyPct,
    exactCount,
    accentWarnCount,
    totalCount: m,
  };
}
