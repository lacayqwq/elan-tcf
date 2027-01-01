import { CefrLevel, ExamAnswerRecord, SectionScore, TcfQuestion, TcfSection } from '../types';

export const LEVEL_WEIGHTS: Record<Exclude<CefrLevel, 'A0'>, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 5,
  C1: 6,
};

export const SECTION_META: Record<
  TcfSection,
  { code: TcfSection; label: string; labelFr: string; officialCount: number; officialMinutes: number }
> = {
  CO: {
    code: 'CO',
    label: '听力理解',
    labelFr: 'Compréhension orale',
    officialCount: 29,
    officialMinutes: 25,
  },
  MSL: {
    code: 'MSL',
    label: '语言结构',
    labelFr: 'Maîtrise des structures de la langue',
    officialCount: 18,
    officialMinutes: 15,
  },
  CE: {
    code: 'CE',
    label: '阅读理解',
    labelFr: 'Compréhension écrite',
    officialCount: 29,
    officialMinutes: 45,
  },
};

export function scoreToCefr(score: number): CefrLevel {
  if (score < 100) return 'A0';
  if (score < 200) return 'A1';
  if (score < 300) return 'A2';
  if (score < 400) return 'B1';
  if (score < 500) return 'B2';
  if (score < 600) return 'C1';
  return 'C1'; // Cap display or label 600-699 as C1/C2
}

export function getScoreBandLabel(score: number): string {
  if (score < 100) return 'A0 · 零基础起步';
  if (score < 200) return 'A1 · 入门级';
  if (score < 300) return 'A2 · 基础级';
  if (score < 400) return 'B1 · 进阶级';
  if (score < 500) return 'B2 · 目标达标级';
  if (score < 600) return 'C1 · 高级流利级';
  return 'C2 · 精通级';
}

export const LEVEL_CEILINGS: Record<Exclude<CefrLevel, 'A0'>, number> = {
  A1: 199,
  A2: 299,
  B1: 399,
  B2: 499,
  C1: 699,
};

export function ratioToTcfScore(ratio: number, maxScore = 699): number {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (maxScore <= 100) return Math.round(clamped * maxScore);
  return Math.round(100 + clamped * (maxScore - 100));
}

function getMaxPossibleScore(questions: TcfQuestion[]): number {
  if (questions.length === 0) return 699;
  return Math.max(...questions.map((q) => LEVEL_CEILINGS[q.level] || 699));
}

export function computeExamScores(
  questions: TcfQuestion[],
  answers: ExamAnswerRecord[]
): {
  overallScore: number;
  overallCefr: CefrLevel;
  sectionScores: SectionScore[];
  weightedRatio: number;
} {
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  const sections: TcfSection[] = ['CO', 'MSL', 'CE'];
  const sectionScores: SectionScore[] = [];

  let totalWeight = 0;
  let earnedWeight = 0;

  for (const section of sections) {
    const qs = questions.filter((q) => q.section === section);
    if (qs.length === 0) continue;
    let secTotalWeight = 0;
    let secEarnedWeight = 0;
    let correct = 0;

    for (const q of qs) {
      const w = LEVEL_WEIGHTS[q.level] || 1;
      secTotalWeight += w;
      totalWeight += w;
      const ans = answerMap.get(q.id);
      if (ans?.isCorrect) {
        correct += 1;
        secEarnedWeight += w;
        earnedWeight += w;
      }
    }

    const secRatio = secTotalWeight > 0 ? secEarnedWeight / secTotalWeight : 0;
    const secCeiling = getMaxPossibleScore(qs);
    const score = secRatio === 0 ? 50 : ratioToTcfScore(secRatio, secCeiling);
    sectionScores.push({
      section,
      correct,
      total: qs.length,
      score,
      cefr: scoreToCefr(score),
    });
  }

  const weightedRatio = totalWeight > 0 ? earnedWeight / totalWeight : 0;
  const overallCeiling = getMaxPossibleScore(questions);
  const overallScore = weightedRatio === 0 ? 50 : ratioToTcfScore(weightedRatio, overallCeiling);

  return {
    overallScore,
    overallCefr: scoreToCefr(overallScore),
    sectionScores,
    weightedRatio,
  };
}

export function getB2GapMessage(score: number): string {
  const diff = 400 - score;
  if (score >= 500) {
    return '已超过 TCF B2 目标线并达到 C1 区间，建议重点保持阅读速度与高阶听力反应。';
  }
  if (score >= 400) {
    return `恭喜！当前估分已进入 TCF B2 达标区间（400–499），距离稳固 B2/冲击 C1 仅差 ${500 - score} 分。`;
  }
  if (score >= 300) {
    return `当前处于 B1 区间，距离 B2 达标线（400 分）还差 ${diff} 分。重点攻克虚拟式、关系代词与 B2 听力态度题。`;
  }
  if (score >= 200) {
    return `当前处于 A2 基础区间，距离 B2（400 分）还差 ${diff} 分。先稳住复合过去时/未完成过去时与高频词卡。`;
  }
  return `当前处于零基础/A1 起步区间，距离 B2（400 分）还差 ${diff} 分。完全正常！从 A0 拼读实验室和第 1 课开始稳步积累。`;
}
