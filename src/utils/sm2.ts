import { Sm2CardState } from '../types';

export type Sm2Rating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export function createInitialSm2State(wordId: string): Sm2CardState {
  return {
    wordId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: 0,
    lastReviewedAt: 0,
    totalReviews: 0,
    lapses: 0,
  };
}

export function computeSm2(
  current: Sm2CardState | undefined,
  wordId: string,
  rating: Sm2Rating,
  now = Date.now()
): Sm2CardState {
  const prev = current || createInitialSm2State(wordId);
  let { repetitions, intervalDays, easeFactor, lapses } = prev;

  if (rating === 1) {
    // Again: reset repetitions, show again in 10 minutes
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    return {
      wordId,
      repetitions,
      intervalDays,
      easeFactor: Number(easeFactor.toFixed(2)),
      dueAt: now + 10 * MINUTE,
      lastReviewedAt: now,
      totalReviews: prev.totalReviews + 1,
      lapses,
    };
  }

  // SM-2 quality mapping: 2->3, 3->4, 4->5
  const q = rating === 2 ? 3 : rating === 3 ? 4 : 5;
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (rating === 2) {
    // Hard
    if (repetitions === 0) {
      intervalDays = 1;
      repetitions = 1;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      repetitions += 1;
    }
  } else if (rating === 3) {
    // Good
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  } else {
    // Easy
    if (repetitions === 0) {
      intervalDays = 4;
    } else if (repetitions === 1) {
      intervalDays = 7;
    } else {
      intervalDays = Math.max(4, Math.round(intervalDays * easeFactor * 1.3));
    }
    repetitions += 1;
  }

  return {
    wordId,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    dueAt: now + intervalDays * DAY,
    lastReviewedAt: now,
    totalReviews: prev.totalReviews + 1,
    lapses,
  };
}

export function previewSm2Interval(
  current: Sm2CardState | undefined,
  wordId: string,
  rating: Sm2Rating
): string {
  if (rating === 1) return '10分钟';
  const next = computeSm2(current, wordId, rating, 0);
  if (next.intervalDays < 30) return `${next.intervalDays}天`;
  const months = Math.round((next.intervalDays / 30) * 10) / 10;
  return `${months}个月`;
}

export function isCardDue(state: Sm2CardState | undefined, now = Date.now()): boolean {
  if (!state) return true;
  return state.dueAt <= now;
}

export function isCardMastered(state: Sm2CardState | undefined): boolean {
  if (!state) return false;
  return state.repetitions >= 2 && state.intervalDays >= 3;
}
