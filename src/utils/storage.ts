import { AppState, DailyActivity } from '../types';

export const STORAGE_KEY = 'elan_tcf_state_v1';

export function getLocalDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateStr(d);
}

export function createEmptyDailyActivity(date = getLocalDateStr()): DailyActivity {
  return {
    date,
    xp: 0,
    lessonsDone: 0,
    vocabReviewed: 0,
    drillsDone: 0,
    newCardsIntroduced: 0,
    listeningDone: 0,
  };
}

function normalizeDailyActivity(raw: unknown, fallbackDate: string): DailyActivity {
  const base = createEmptyDailyActivity(fallbackDate);
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Partial<DailyActivity>;
  return {
    date: typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : fallbackDate,
    xp: Math.max(0, Number(o.xp) || 0),
    lessonsDone: Math.max(0, Number(o.lessonsDone) || 0),
    vocabReviewed: Math.max(0, Number(o.vocabReviewed) || 0),
    drillsDone: Math.max(0, Number(o.drillsDone) || 0),
    newCardsIntroduced: Math.max(0, Number(o.newCardsIntroduced) || 0),
    listeningDone: Math.max(0, Number(o.listeningDone) || 0),
  };
}

function pruneActivityLog(log: Record<string, DailyActivity>): Record<string, DailyActivity> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 365);
  const cutoffStr = getLocalDateStr(cutoff);
  const out: Record<string, DailyActivity> = {};
  for (const [k, v] of Object.entries(log)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && k >= cutoffStr) {
      out[k] = normalizeDailyActivity(v, k);
    }
  }
  return out;
}

export function createDefaultState(): AppState {
  const today = getLocalDateStr();
  return {
    version: 1,
    userLevel: 'A0',
    targetExam: 'TCF TP B2',
    targetDate: '',
    xp: 0,
    dailyGoalXp: 50,
    streakDays: 0,
    lastStudyDate: '',
    todayActivity: createEmptyDailyActivity(today),
    completedLessons: [],
    lessonScores: {},
    sm2Cards: {},
    genderStats: {
      correct: 0,
      total: 0,
      bestStreak: 0,
    },
    verbStats: {
      correct: 0,
      total: 0,
    },
    examHistory: [],
    mistakes: [],
    tts: {
      voiceURI: '',
      rate: 0.85,
      autoSpeak: false,
    },
    ai: {
      enabled: false,
      provider: 'deepseek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: '',
      model: 'deepseek-chat',
    },
    onboarded: false,
    startLevel: 'A0',
    newCardsPerDay: 15,
    activityLog: {},
    theme: 'system',
    listeningStats: {
      dictationDone: 0,
      dictationScoreSum: 0,
      numberCorrect: 0,
      numberTotal: 0,
      shadowingDone: 0,
    },
  };
}

export function normalizeState(raw: unknown): AppState {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AppState>;
  const today = getLocalDateStr();
  const yesterday = getYesterdayDateStr();

  const todayActivity =
    obj.todayActivity && obj.todayActivity.date === today
      ? normalizeDailyActivity(obj.todayActivity, today)
      : createEmptyDailyActivity(today);

  const lastStudyDate = typeof obj.lastStudyDate === 'string' ? obj.lastStudyDate : '';
  const streakDays =
    lastStudyDate === today || lastStudyDate === yesterday
      ? Math.max(0, Number(obj.streakDays) || 0)
      : 0;

  const completedLessons = Array.isArray(obj.completedLessons) ? obj.completedLessons : [];
  const xp = Math.max(0, Number(obj.xp) || 0);

  const rawLog = obj.activityLog && typeof obj.activityLog === 'object' ? obj.activityLog : {};
  const activityLog = pruneActivityLog(rawLog as Record<string, DailyActivity>);
  if (todayActivity.xp > 0 || todayActivity.lessonsDone > 0 || todayActivity.vocabReviewed > 0 || todayActivity.drillsDone > 0 || todayActivity.listeningDone > 0) {
    activityLog[today] = todayActivity;
  } else if (obj.todayActivity && obj.todayActivity.date && /^\d{4}-\d{2}-\d{2}$/.test(obj.todayActivity.date) && obj.todayActivity.xp > 0) {
    activityLog[obj.todayActivity.date] = normalizeDailyActivity(obj.todayActivity, obj.todayActivity.date);
  }

  const onboarded =
    typeof obj.onboarded === 'boolean'
      ? obj.onboarded
      : completedLessons.length > 0 || xp > 0;

  const startLevel =
    obj.startLevel === 'A0' || obj.startLevel === 'A1' || obj.startLevel === 'A2' || obj.startLevel === 'B1'
      ? obj.startLevel
      : 'A0';

  const theme =
    obj.theme === 'light' || obj.theme === 'dark' || obj.theme === 'system'
      ? obj.theme
      : 'system';

  return {
    version: 1,
    userLevel: obj.userLevel || 'A0',
    targetExam: 'TCF TP B2',
    targetDate: typeof obj.targetDate === 'string' ? obj.targetDate : '',
    xp,
    dailyGoalXp: Math.max(10, Number(obj.dailyGoalXp) || 50),
    streakDays,
    lastStudyDate,
    todayActivity,
    completedLessons,
    lessonScores: obj.lessonScores && typeof obj.lessonScores === 'object' ? obj.lessonScores : {},
    sm2Cards: obj.sm2Cards && typeof obj.sm2Cards === 'object' ? obj.sm2Cards : {},
    genderStats: {
      correct: Math.max(0, Number(obj.genderStats?.correct) || 0),
      total: Math.max(0, Number(obj.genderStats?.total) || 0),
      bestStreak: Math.max(0, Number(obj.genderStats?.bestStreak) || 0),
    },
    verbStats: {
      correct: Math.max(0, Number(obj.verbStats?.correct) || 0),
      total: Math.max(0, Number(obj.verbStats?.total) || 0),
    },
    examHistory: Array.isArray(obj.examHistory) ? obj.examHistory : [],
    mistakes: Array.isArray(obj.mistakes) ? obj.mistakes : [],
    tts: {
      voiceURI: typeof obj.tts?.voiceURI === 'string' ? obj.tts.voiceURI : '',
      rate: Math.min(1.2, Math.max(0.65, Number(obj.tts?.rate) || 0.85)),
      autoSpeak: Boolean(obj.tts?.autoSpeak),
    },
    ai: {
      enabled: Boolean(obj.ai?.enabled),
      provider: obj.ai?.provider || 'deepseek',
      baseUrl: typeof obj.ai?.baseUrl === 'string' ? obj.ai.baseUrl : 'https://api.deepseek.com/v1',
      apiKey: typeof obj.ai?.apiKey === 'string' ? obj.ai.apiKey : '',
      model: typeof obj.ai?.model === 'string' ? obj.ai.model : 'deepseek-chat',
    },
    onboarded,
    startLevel,
    newCardsPerDay: Math.min(60, Math.max(5, Number(obj.newCardsPerDay) || 15)),
    activityLog,
    theme,
    listeningStats: {
      dictationDone: Math.max(0, Number(obj.listeningStats?.dictationDone) || 0),
      dictationScoreSum: Math.max(0, Number(obj.listeningStats?.dictationScoreSum) || 0),
      numberCorrect: Math.max(0, Number(obj.listeningStats?.numberCorrect) || 0),
      numberTotal: Math.max(0, Number(obj.listeningStats?.numberTotal) || 0),
      shadowingDone: Math.max(0, Number(obj.listeningStats?.shadowingDone) || 0),
    },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function applyStudyActivity(
  state: AppState,
  delta: {
    xp?: number;
    lessonsDone?: number;
    vocabReviewed?: number;
    drillsDone?: number;
    newCardsIntroduced?: number;
    listeningDone?: number;
  }
): AppState {
  const today = getLocalDateStr();
  const yesterday = getYesterdayDateStr();
  const baseActivity =
    state.todayActivity.date === today ? state.todayActivity : createEmptyDailyActivity(today);

  let newStreak = state.streakDays;
  if (state.lastStudyDate === today) {
    newStreak = Math.max(1, state.streakDays);
  } else if (state.lastStudyDate === yesterday) {
    newStreak = state.streakDays + 1;
  } else {
    newStreak = 1;
  }

  const addXp = delta.xp || 0;
  const updatedActivity: DailyActivity = {
    date: today,
    xp: baseActivity.xp + addXp,
    lessonsDone: baseActivity.lessonsDone + (delta.lessonsDone || 0),
    vocabReviewed: baseActivity.vocabReviewed + (delta.vocabReviewed || 0),
    drillsDone: baseActivity.drillsDone + (delta.drillsDone || 0),
    newCardsIntroduced: baseActivity.newCardsIntroduced + (delta.newCardsIntroduced || 0),
    listeningDone: baseActivity.listeningDone + (delta.listeningDone || 0),
  };

  return {
    ...state,
    xp: state.xp + addXp,
    streakDays: newStreak,
    lastStudyDate: today,
    todayActivity: updatedActivity,
    activityLog: {
      ...state.activityLog,
      [today]: updatedActivity,
    },
  };
}

export function exportStateAsJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedState(jsonText: string): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: '文件内容不是有效的 JSON 对象。' };
    }
    if (parsed.version !== 1 && !Array.isArray(parsed.completedLessons) && !parsed.sm2Cards) {
      return { ok: false, error: '未检测到 Élan TCF 学习备份格式。' };
    }
    return { ok: true, state: normalizeState(parsed) };
  } catch {
    return { ok: false, error: 'JSON 解析失败，请确认文件未损坏。' };
  }
}
