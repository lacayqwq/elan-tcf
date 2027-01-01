import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AiSettings,
  AppState,
  CefrLevel,
  ExamAttempt,
  Lesson,
  MistakeItem,
  StartLevel,
  ThemeMode,
  TtsSettings,
} from '../types';
import {
  applyStudyActivity,
  createDefaultState,
  exportStateAsJson,
  loadState,
  parseImportedState,
  saveState,
} from '../utils/storage';
import { computeSm2, isCardDue, isCardMastered, Sm2Rating } from '../utils/sm2';
import { CURRICULUM } from '../data/curriculum';
import { ALL_VOCABULARY } from '../data/banks';

const LEVEL_RANK: Record<string, number> = { A0: 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

interface OnboardingConfig {
  startLevel: StartLevel;
  targetDate: string;
  newCardsPerDay: number;
  dailyGoalXp: number;
  ttsRate?: number;
}

interface AppContextValue {
  state: AppState;
  dueReviewVocabCount: number;
  unseenVocabCount: number;
  remainingNewCardsToday: number;
  dueVocabCount: number;
  masteredVocabCount: number;
  unresolvedMistakesCount: number;
  estimatedCefr: CefrLevel;
  estimatedTcfScore: number;
  nextLesson: Lesson;
  completeLesson: (lessonId: string, accuracyPct: number, xpReward: number) => void;
  reviewVocabCard: (wordId: string, rating: Sm2Rating) => void;
  recordGenderResult: (isCorrect: boolean, currentStreak: number) => void;
  recordVerbResult: (isCorrect: boolean) => void;
  recordDictationResult: (accuracyPct: number) => void;
  recordNumberDrillResult: (isCorrect: boolean) => void;
  recordShadowingResult: () => void;
  saveExamAttempt: (attempt: ExamAttempt) => void;
  addMistake: (mistake: Omit<MistakeItem, 'id' | 'createdAt' | 'resolved'>) => void;
  resolveMistake: (id: string, resolved?: boolean) => void;
  incrementMistakeRetry: (id: string, solved: boolean) => void;
  removeMistake: (id: string) => void;
  updateTtsSettings: (patch: Partial<TtsSettings>) => void;
  updateAiSettings: (patch: Partial<AiSettings>) => void;
  updateTargetDate: (dateStr: string) => void;
  updateDailyGoalXp: (goal: number) => void;
  updateNewCardsPerDay: (count: number) => void;
  updateTheme: (theme: ThemeMode) => void;
  completeOnboarding: (cfg: OnboardingConfig) => void;
  reopenOnboarding: () => void;
  exportData: () => string;
  importData: (jsonText: string) => { ok: true } | { ok: false; error: string };
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function deriveEstimatedLevel(state: AppState): { cefr: CefrLevel; score: number } {
  const latestMock = state.examHistory.find(
    (e) => e.mode === 'mock' && e.sections.length >= 2
  );
  const doneCount = state.completedLessons.length;
  const ratio = doneCount / CURRICULUM.length;

  let courseScore = 60;
  if (doneCount >= 18) courseScore = 445;
  else if (doneCount >= 15) courseScore = 395;
  else if (doneCount >= 12) courseScore = 330;
  else if (doneCount >= 9) courseScore = 250;
  else if (doneCount >= 5) courseScore = 175;
  else if (doneCount >= 1) courseScore = 95 + Math.round(ratio * 100);

  if (latestMock) {
    const score = Math.round(latestMock.overallScore * 0.75 + courseScore * 0.25);
    const cefr: CefrLevel =
      score < 100 ? 'A0' : score < 200 ? 'A1' : score < 300 ? 'A2' : score < 400 ? 'B1' : score < 500 ? 'B2' : 'C1';
    return { cefr, score };
  }

  const cefr: CefrLevel =
    courseScore < 100
      ? 'A0'
      : courseScore < 200
        ? 'A1'
        : courseScore < 300
          ? 'A2'
          : courseScore < 400
            ? 'B1'
            : 'B2';
  return { cefr, score: courseScore };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');

    const apply = () => {
      const shouldDark =
        state.theme === 'dark' || (state.theme === 'system' && Boolean(mq?.matches));
      root.classList.toggle('dark', shouldDark);
    };

    apply();
    if (state.theme === 'system' && mq) {
      mq.addEventListener?.('change', apply);
      return () => mq.removeEventListener?.('change', apply);
    }
    return undefined;
  }, [state.theme]);

  const completeLesson = useCallback((lessonId: string, accuracyPct: number, xpReward: number) => {
    setState((prev) => {
      const alreadyDone = prev.completedLessons.includes(lessonId);
      const earnedXp = alreadyDone ? Math.max(10, Math.round(xpReward * 0.4)) : xpReward;
      const updated = applyStudyActivity(prev, { xp: earnedXp, lessonsDone: 1 });
      const prevScore = prev.lessonScores[lessonId] || 0;
      const completedLessons = alreadyDone
        ? prev.completedLessons
        : [...prev.completedLessons, lessonId];
      return {
        ...updated,
        completedLessons,
        lessonScores: {
          ...prev.lessonScores,
          [lessonId]: Math.max(prevScore, accuracyPct),
        },
      };
    });
  }, []);

  const reviewVocabCard = useCallback((wordId: string, rating: Sm2Rating) => {
    setState((prev) => {
      const isNew = !prev.sm2Cards[wordId];
      const nextCard = computeSm2(prev.sm2Cards[wordId], wordId, rating);
      const updated = applyStudyActivity(prev, {
        xp: rating >= 3 ? 3 : 1,
        vocabReviewed: 1,
        newCardsIntroduced: isNew ? 1 : 0,
      });
      return {
        ...updated,
        sm2Cards: {
          ...prev.sm2Cards,
          [wordId]: nextCard,
        },
      };
    });
  }, []);

  const recordGenderResult = useCallback((isCorrect: boolean, currentStreak: number) => {
    setState((prev) => {
      const updated = applyStudyActivity(prev, {
        xp: isCorrect ? 2 : 0,
        drillsDone: 1,
      });
      return {
        ...updated,
        genderStats: {
          correct: prev.genderStats.correct + (isCorrect ? 1 : 0),
          total: prev.genderStats.total + 1,
          bestStreak: Math.max(prev.genderStats.bestStreak, currentStreak),
        },
      };
    });
  }, []);

  const recordVerbResult = useCallback((isCorrect: boolean) => {
    setState((prev) => {
      const updated = applyStudyActivity(prev, {
        xp: isCorrect ? 3 : 1,
        drillsDone: 1,
      });
      return {
        ...updated,
        verbStats: {
          correct: prev.verbStats.correct + (isCorrect ? 1 : 0),
          total: prev.verbStats.total + 1,
        },
      };
    });
  }, []);

  const recordDictationResult = useCallback((accuracyPct: number) => {
    setState((prev) => {
      const clamped = Math.max(0, Math.min(100, Math.round(accuracyPct)));
      const xp = clamped >= 85 ? 6 : clamped >= 60 ? 4 : 2;
      const updated = applyStudyActivity(prev, { xp, listeningDone: 1, drillsDone: 1 });
      return {
        ...updated,
        listeningStats: {
          ...prev.listeningStats,
          dictationDone: prev.listeningStats.dictationDone + 1,
          dictationScoreSum: prev.listeningStats.dictationScoreSum + clamped,
        },
      };
    });
  }, []);

  const recordNumberDrillResult = useCallback((isCorrect: boolean) => {
    setState((prev) => {
      const updated = applyStudyActivity(prev, {
        xp: isCorrect ? 3 : 1,
        listeningDone: 1,
        drillsDone: 1,
      });
      return {
        ...updated,
        listeningStats: {
          ...prev.listeningStats,
          numberCorrect: prev.listeningStats.numberCorrect + (isCorrect ? 1 : 0),
          numberTotal: prev.listeningStats.numberTotal + 1,
        },
      };
    });
  }, []);

  const recordShadowingResult = useCallback(() => {
    setState((prev) => {
      const updated = applyStudyActivity(prev, { xp: 4, listeningDone: 1 });
      return {
        ...updated,
        listeningStats: {
          ...prev.listeningStats,
          shadowingDone: prev.listeningStats.shadowingDone + 1,
        },
      };
    });
  }, []);

  const saveExamAttempt = useCallback((attempt: ExamAttempt) => {
    setState((prev) => {
      const earnedXp = attempt.mode === 'mock' ? 40 : 20;
      const updated = applyStudyActivity(prev, { xp: earnedXp, drillsDone: 1 });
      return {
        ...updated,
        examHistory: [attempt, ...prev.examHistory].slice(0, 30),
      };
    });
  }, []);

  const addMistake = useCallback((mistake: Omit<MistakeItem, 'id' | 'createdAt' | 'resolved'>) => {
    setState((prev) => {
      const exists = prev.mistakes.some(
        (m) => !m.resolved && m.prompt === mistake.prompt && m.correctAnswer === mistake.correctAnswer
      );
      if (exists) return prev;
      const newItem: MistakeItem = {
        ...mistake,
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        resolved: false,
        retryCount: 0,
      };
      return {
        ...prev,
        mistakes: [newItem, ...prev.mistakes].slice(0, 150),
      };
    });
  }, []);

  const resolveMistake = useCallback((id: string, resolved = true) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, resolved } : m)),
    }));
  }, []);

  const incrementMistakeRetry = useCallback((id: string, solved: boolean) => {
    setState((prev) => {
      const updated = solved ? applyStudyActivity(prev, { xp: 5, drillsDone: 1 }) : prev;
      return {
        ...updated,
        mistakes: prev.mistakes.map((m) =>
          m.id === id
            ? {
                ...m,
                retryCount: (m.retryCount || 0) + 1,
                resolved: solved ? true : m.resolved,
              }
            : m
        ),
      };
    });
  }, []);

  const removeMistake = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
    }));
  }, []);

  const updateTtsSettings = useCallback((patch: Partial<TtsSettings>) => {
    setState((prev) => ({ ...prev, tts: { ...prev.tts, ...patch } }));
  }, []);

  const updateAiSettings = useCallback((patch: Partial<AiSettings>) => {
    setState((prev) => ({ ...prev, ai: { ...prev.ai, ...patch } }));
  }, []);

  const updateTargetDate = useCallback((dateStr: string) => {
    setState((prev) => ({ ...prev, targetDate: dateStr }));
  }, []);

  const updateDailyGoalXp = useCallback((goal: number) => {
    setState((prev) => ({ ...prev, dailyGoalXp: Math.max(10, Math.min(300, goal)) }));
  }, []);

  const updateNewCardsPerDay = useCallback((count: number) => {
    setState((prev) => ({ ...prev, newCardsPerDay: Math.max(5, Math.min(60, count)) }));
  }, []);

  const updateTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const completeOnboarding = useCallback((cfg: OnboardingConfig) => {
    setState((prev) => ({
      ...prev,
      onboarded: true,
      startLevel: cfg.startLevel,
      targetDate: cfg.targetDate,
      newCardsPerDay: Math.max(5, Math.min(60, cfg.newCardsPerDay)),
      dailyGoalXp: Math.max(10, Math.min(300, cfg.dailyGoalXp)),
      tts: cfg.ttsRate ? { ...prev.tts, rate: cfg.ttsRate } : prev.tts,
    }));
  }, []);

  const reopenOnboarding = useCallback(() => {
    setState((prev) => ({ ...prev, onboarded: false }));
  }, []);

  const exportData = useCallback(() => exportStateAsJson(state), [state]);

  const importData = useCallback((jsonText: string) => {
    const res = parseImportedState(jsonText);
    if (!res.ok) return res;
    setState(res.state);
    return { ok: true as const };
  }, []);

  const resetAllData = useCallback(() => {
    setState(createDefaultState());
  }, []);

  const dueReviewVocabCount = useMemo(
    () =>
      ALL_VOCABULARY.filter(
        (w) => Boolean(state.sm2Cards[w.id]) && isCardDue(state.sm2Cards[w.id])
      ).length,
    [state.sm2Cards]
  );

  const unseenVocabCount = useMemo(
    () => ALL_VOCABULARY.filter((w) => !state.sm2Cards[w.id]).length,
    [state.sm2Cards]
  );

  const remainingNewCardsToday = useMemo(
    () => Math.max(0, state.newCardsPerDay - state.todayActivity.newCardsIntroduced),
    [state.newCardsPerDay, state.todayActivity.newCardsIntroduced]
  );

  const dueVocabCount = useMemo(
    () => dueReviewVocabCount + Math.min(unseenVocabCount, remainingNewCardsToday),
    [dueReviewVocabCount, unseenVocabCount, remainingNewCardsToday]
  );

  const masteredVocabCount = useMemo(
    () => ALL_VOCABULARY.filter((w) => isCardMastered(state.sm2Cards[w.id])).length,
    [state.sm2Cards]
  );

  const unresolvedMistakesCount = useMemo(
    () => state.mistakes.filter((m) => !m.resolved).length,
    [state.mistakes]
  );

  const { cefr: estimatedCefr, score: estimatedTcfScore } = useMemo(
    () => deriveEstimatedLevel(state),
    [state]
  );

  const nextLesson = useMemo(() => {
    const minRank = LEVEL_RANK[state.startLevel] ?? 0;
    const atOrAbove = CURRICULUM.find(
      (l) => !state.completedLessons.includes(l.id) && (LEVEL_RANK[l.level] ?? 0) >= minRank
    );
    const firstIncomplete = CURRICULUM.find((l) => !state.completedLessons.includes(l.id));
    return atOrAbove || firstIncomplete || CURRICULUM[CURRICULUM.length - 1];
  }, [state.completedLessons, state.startLevel]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dueReviewVocabCount,
      unseenVocabCount,
      remainingNewCardsToday,
      dueVocabCount,
      masteredVocabCount,
      unresolvedMistakesCount,
      estimatedCefr,
      estimatedTcfScore,
      nextLesson,
      completeLesson,
      reviewVocabCard,
      recordGenderResult,
      recordVerbResult,
      recordDictationResult,
      recordNumberDrillResult,
      recordShadowingResult,
      saveExamAttempt,
      addMistake,
      resolveMistake,
      incrementMistakeRetry,
      removeMistake,
      updateTtsSettings,
      updateAiSettings,
      updateTargetDate,
      updateDailyGoalXp,
      updateNewCardsPerDay,
      updateTheme,
      completeOnboarding,
      reopenOnboarding,
      exportData,
      importData,
      resetAllData,
    }),
    [
      state,
      dueReviewVocabCount,
      unseenVocabCount,
      remainingNewCardsToday,
      dueVocabCount,
      masteredVocabCount,
      unresolvedMistakesCount,
      estimatedCefr,
      estimatedTcfScore,
      nextLesson,
      completeLesson,
      reviewVocabCard,
      recordGenderResult,
      recordVerbResult,
      recordDictationResult,
      recordNumberDrillResult,
      recordShadowingResult,
      saveExamAttempt,
      addMistake,
      resolveMistake,
      incrementMistakeRetry,
      removeMistake,
      updateTtsSettings,
      updateAiSettings,
      updateTargetDate,
      updateDailyGoalXp,
      updateNewCardsPerDay,
      updateTheme,
      completeOnboarding,
      reopenOnboarding,
      exportData,
      importData,
      resetAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
