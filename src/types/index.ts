export type CefrLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type StudyLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2';
export type TcfSection = 'CO' | 'MSL' | 'CE';
export type MainTab = 'learn' | 'vocab' | 'listen' | 'exam' | 'profile';

export interface PhonicsLetter {
  letter: string;
  name: string;
  ipa: string;
  zhCue: string;
  exampleFr: string;
  exampleZh: string;
}

export interface DiacriticItem {
  symbol: string;
  nameFr: string;
  nameZh: string;
  effect: string;
  examples: { fr: string; ipa: string; zh: string }[];
}

export interface PhonicsRule {
  id: string;
  category: '元音组合' | '鼻化元音' | '辅音规律' | '词尾与联诵';
  pattern: string;
  ipa: string;
  zhCue: string;
  explanation: string;
  examples: { fr: string; ipa: string; zh: string }[];
}

export interface LessonTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface LessonContrast {
  wrong: string;
  right: string;
  why: string;
}

export interface LessonCard {
  id: string;
  title: string;
  badge?: string;
  body: string;
  keyPoints?: string[];
  table?: LessonTable;
  highlightRule?: string;
  contrasts?: LessonContrast[];
  tcfTip?: string;
  examples: {
    fr: string;
    ipa?: string;
    zh: string;
    note?: string;
  }[];
}

export type ExerciseType = 'mcq' | 'audio_mcq' | 'sentence_build' | 'gender_pick';

export interface LessonExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  audioText?: string;
  displayFr?: string;
  options?: string[];
  correctIndex?: number;
  tokens?: string[];
  correctOrder?: string[];
  genderAnswer?: 'm' | 'f';
  nounMeaning?: string;
  explanation: string;
}

export interface Lesson {
  id: string;
  order: number;
  level: StudyLevel;
  title: string;
  subtitle: string;
  durationMin: number;
  xpReward: number;
  tcfTag?: string;
  objectives?: string[];
  summaryTakeaways?: string[];
  cards: LessonCard[];
  exercises: LessonExercise[];
}

export interface VocabWord {
  id: string;
  french: string;
  article?: string;
  gender?: 'm' | 'f';
  pos: string;
  ipa: string;
  chinese: string;
  level: StudyLevel;
  exampleFr: string;
  exampleZh: string;
  tip: string;
}

export interface Sm2CardState {
  wordId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number; // epoch ms
  lastReviewedAt: number;
  totalReviews: number;
  lapses: number;
}

export type VerbTense =
  | 'present'
  | 'passe_compose'
  | 'imparfait'
  | 'futur_simple'
  | 'conditionnel'
  | 'subjonctif';

export type VerbPersonKey = 'je' | 'tu' | 'il' | 'nous' | 'vous' | 'ils';

export interface VerbEntry {
  id: string;
  infinitive: string;
  chinese: string;
  level: StudyLevel;
  group: '规则 -er' | '规则 -ir' | '不规则' | '助动词' | '无人称';
  auxiliary: 'avoir' | 'être';
  pastParticiple: string;
  hint: string;
  impersonal?: boolean;
  conjugations: Record<VerbTense, Partial<Record<VerbPersonKey, string>>>;
}

export type CeDocType = 'sms' | 'notice' | 'email' | 'article' | 'editorial';

export interface TcfQuestion {
  id: string;
  section: TcfSection;
  level: Exclude<CefrLevel, 'A0'>;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationZh: string;
  // CO
  audioScript?: string;
  scenario?: string;
  keywordsFr?: string[];
  // MSL
  sentence?: string;
  grammarTag?: string;
  // CE
  docType?: CeDocType;
  docTitle?: string;
  passage?: string;
}

export interface ExamAnswerRecord {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
}

export interface SectionScore {
  section: TcfSection;
  correct: number;
  total: number;
  score: number;
  cefr: CefrLevel;
}

export interface ExamAttempt {
  id: string;
  mode: 'mock' | 'practice';
  title: string;
  sections: TcfSection[];
  createdAt: number;
  durationSec: number;
  overallScore: number;
  overallCefr: CefrLevel;
  sectionScores: SectionScore[];
  answers: ExamAnswerRecord[];
}

export interface MistakeItem {
  id: string;
  source: 'lesson' | 'exam';
  section?: TcfSection;
  level: CefrLevel;
  prompt: string;
  displayFr?: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  createdAt: number;
  resolved: boolean;
  referenceId?: string;
  exerciseId?: string;
  retryCount?: number;
}

export interface TtsSettings {
  voiceURI: string;
  rate: number;
  autoSpeak: boolean;
}

export interface AiSettings {
  enabled: boolean;
  provider: 'openai' | 'deepseek' | 'openrouter' | 'custom';
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  xp: number;
  lessonsDone: number;
  vocabReviewed: number;
  drillsDone: number;
  newCardsIntroduced: number;
  listeningDone: number;
}

export type ThemeMode = 'system' | 'light' | 'dark';
export type StartLevel = 'A0' | 'A1' | 'A2' | 'B1';

export interface ListeningStats {
  dictationDone: number;
  dictationScoreSum: number; // sum of per-sentence accuracy %
  numberCorrect: number;
  numberTotal: number;
  shadowingDone: number;
}

export interface AppState {
  version: 1;
  userLevel: CefrLevel;
  targetExam: 'TCF TP B2';
  targetDate: string; // YYYY-MM-DD or ''
  xp: number;
  dailyGoalXp: number;
  streakDays: number;
  lastStudyDate: string;
  todayActivity: DailyActivity;
  completedLessons: string[];
  lessonScores: Record<string, number>;
  sm2Cards: Record<string, Sm2CardState>;
  genderStats: {
    correct: number;
    total: number;
    bestStreak: number;
  };
  verbStats: {
    correct: number;
    total: number;
  };
  examHistory: ExamAttempt[];
  mistakes: MistakeItem[];
  tts: TtsSettings;
  ai: AiSettings;
  onboarded: boolean;
  startLevel: StartLevel;
  newCardsPerDay: number;
  activityLog: Record<string, DailyActivity>;
  theme: ThemeMode;
  listeningStats: ListeningStats;
}
