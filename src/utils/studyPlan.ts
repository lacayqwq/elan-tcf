import { AppState } from '../types';

export interface StudyPlanSummary {
  daysLeft: number;
  isDefaultHorizon: boolean;
  remainingLessons: number;
  remainingVocab: number;
  phaseLabel: string;
  recommendedLessonsPerWeek: number;
  recommendedNewCardsPerDay: number;
  recommendedDailyMinutes: number;
  recommendedWeeklyMocks: number;
  actionSummary: string;
}

export function buildStudyPlan(
  state: AppState,
  totalLessons: number,
  totalVocab: number,
  estimatedScore: number
): StudyPlanSummary {
  let daysLeft = 90;
  let isDefaultHorizon = true;
  if (state.targetDate) {
    const diff = Math.ceil(
      (new Date(`${state.targetDate}T00:00:00`).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
    );
    daysLeft = Math.max(1, diff);
    isDefaultHorizon = false;
  }

  const remainingLessons = Math.max(0, totalLessons - state.completedLessons.length);
  const seenVocab = Object.keys(state.sm2Cards).length;
  const remainingVocab = Math.max(0, totalVocab - seenVocab);
  const weeksLeft = Math.max(1, daysLeft / 7);

  const recommendedLessonsPerWeek =
    remainingLessons === 0
      ? 1
      : Math.min(10, Math.max(1, Math.ceil(remainingLessons / weeksLeft)));

  const recommendedNewCardsPerDay =
    remainingVocab === 0
      ? 5
      : Math.min(35, Math.max(5, Math.ceil(remainingVocab / Math.max(1, Math.min(daysLeft, 180)))));

  const recommendedWeeklyMocks =
    daysLeft <= 21 || estimatedScore >= 350 ? 2 : daysLeft <= 60 ? 1 : 1;

  const recommendedDailyMinutes = Math.min(
    120,
    Math.max(20, recommendedLessonsPerWeek * 4 + Math.round(recommendedNewCardsPerDay * 1.2) + 10)
  );

  let phaseLabel = 'A0 语音破冰期';
  let actionSummary = '每天 10 分钟拼读实验室 + 1 节 A0 课，先建立看到法语就敢读的信心。';

  if (estimatedScore >= 400) {
    phaseLabel = 'B2 稳分冲刺期';
    actionSummary = `已进入 B2 区间！保持每周 ${recommendedWeeklyMocks} 次限时模考，重点清零错题本并练 B2/C1 精听。`;
  } else if (estimatedScore >= 300) {
    phaseLabel = 'B1 语法突破期';
    actionSummary = `距 B2 线还差 ${400 - estimatedScore} 分。建议重点攻克虚拟式/关系代词，每周 ${recommendedWeeklyMocks} 次诊断模考。`;
  } else if (estimatedScore >= 200) {
    phaseLabel = 'A2 基础搭建期';
    actionSummary = `距 B2 线还差 ${400 - estimatedScore} 分。建议每周推进 ${recommendedLessonsPerWeek} 节课，每天 ${recommendedNewCardsPerDay} 新词并加练数字听辨。`;
  } else if (state.completedLessons.length >= 4) {
    phaseLabel = 'A1 核心成型期';
    actionSummary = `已完成语音破冰！每周推进 ${recommendedLessonsPerWeek} 节课 + 阴阳性特训，夯实冠词与核心动词变位。`;
  }

  return {
    daysLeft,
    isDefaultHorizon,
    remainingLessons,
    remainingVocab,
    phaseLabel,
    recommendedLessonsPerWeek,
    recommendedNewCardsPerDay,
    recommendedDailyMinutes,
    recommendedWeeklyMocks,
    actionSummary,
  };
}
