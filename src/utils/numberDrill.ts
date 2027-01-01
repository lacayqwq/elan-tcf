export type NumberDrillCategory = 'all' | 'numbers' | 'time' | 'dates' | 'prices_phones';

export interface NumberDrillQuestion {
  id: string;
  category: Exclude<NumberDrillCategory, 'all'>;
  categoryLabel: string;
  spokenFr: string;
  displayAnswer: string;
  inputAccepted: string[];
  options: string[];
  correctIndex: number;
  hintZh: string;
}

const UNITS = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
];

const TENS = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

const MONTHS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

function below100(n: number): string {
  if (n < 17) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n < 70) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (u === 0) return TENS[t];
    if (u === 1) return `${TENS[t]} et un`;
    return `${TENS[t]}-${UNITS[u]}`;
  }
  if (n < 80) {
    const rem = n - 60;
    if (rem === 11) return 'soixante et onze';
    return `soixante-${below100(rem)}`;
  }
  if (n === 80) return 'quatre-vingts';
  return `quatre-vingt-${below100(n - 80)}`;
}

export function numberToFrench(n: number): string {
  const val = Math.floor(n);
  if (val < 0 || val > 9999) return String(val);
  if (val < 100) return below100(val);
  if (val < 1000) {
    const h = Math.floor(val / 100);
    const rem = val % 100;
    const prefix = h === 1 ? 'cent' : `${UNITS[h]} cent`;
    if (rem === 0) return h > 1 ? `${prefix}s` : 'cent';
    return `${prefix} ${below100(rem)}`;
  }
  const th = Math.floor(val / 1000);
  const rem = val % 1000;
  const prefix = th === 1 ? 'mille' : `${UNITS[th]} mille`;
  if (rem === 0) return prefix;
  return `${prefix} ${numberToFrench(rem)}`;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function uniqueOptions(answer: string, candidates: string[]): { options: string[]; correctIndex: number } {
  const set = new Set<string>();
  for (const c of candidates) {
    if (c && c !== answer) set.add(c);
    if (set.size >= 3) break;
  }
  const options = shuffle([answer, ...Array.from(set).slice(0, 3)]);
  return { options, correctIndex: options.indexOf(answer) };
}

function makeTrickyNumber(): NumberDrillQuestion {
  const pools = [
    () => randInt(60, 99),
    () => randInt(70, 99),
    () => randInt(110, 999),
  ];
  const n = pools[randInt(0, pools.length - 1)]();
  const ans = String(n);
  const spoken = numberToFrench(n);
  const distractors = [
    String(n >= 100 ? n + 10 : (n < 80 ? n + 20 : n - 20)),
    String(n >= 100 ? n - 10 : (n % 10 === 1 ? n + 10 : n - 10)),
    String(n >= 100 ? n + 100 : Math.min(99, Math.max(10, n + (n % 2 === 0 ? 6 : -6)))),
    String(n + 1),
    String(Math.max(10, n - 2)),
  ];
  const { options, correctIndex } = uniqueOptions(ans, distractors);
  return {
    id: `num-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: 'numbers',
    categoryLabel: '数字听辨 (60–999)',
    spokenFr: spoken,
    displayAnswer: ans,
    inputAccepted: [ans],
    options,
    correctIndex,
    hintZh:
      n >= 70 && n < 80
        ? `70–79 = soixante + (10–19)：${spoken} = 60 + ${n - 60}`
        : n >= 80 && n < 100
          ? `80–99 = quatre-vingt(s) + (1–19)：${spoken} = 4×20 + ${n - 80}`
          : `读音拆解：${spoken}`,
  };
}

function hourLabelFr(h: number): string {
  if (h === 0) return 'minuit';
  if (h === 12) return 'midi';
  if (h === 1) return 'une heure';
  return `${numberToFrench(h)} heures`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function makeTimeQuestion(): NumberDrillQuestion {
  const h = randInt(7, 22);
  const minutesPool = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const m = minutesPool[randInt(0, minutesPool.length - 1)];
  let spoken = `Il est ${hourLabelFr(h)}`;
  if (m === 0) spoken += '.';
  else if (m === 15) spoken += Math.random() > 0.5 ? ' et quart.' : ' quinze.';
  else if (m === 30) spoken += Math.random() > 0.5 ? ' et demie.' : ' trente.';
  else spoken += ` ${numberToFrench(m)}.`;

  if (h === 12 && m === 30 && spoken.includes('demie')) {
    spoken = 'Il est midi et demi.'; // midi is masculine
  }

  const ans = `${pad2(h)}:${pad2(m)}`;
  const d1 = `${pad2((h + 1) % 24)}:${pad2(m)}`;
  const d2 = `${pad2(h)}:${pad2((m + 15) % 60)}`;
  const d3 = `${pad2(Math.max(0, h - 1))}:${pad2(m === 45 ? 15 : m === 15 ? 45 : (m + 30) % 60)}`;
  const d4 = `${pad2(h)}:${pad2(m === 15 ? 50 : m === 50 ? 15 : 5)}`;
  const { options, correctIndex } = uniqueOptions(ans, [d1, d2, d3, d4]);

  return {
    id: `time-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: 'time',
    categoryLabel: '时间听辨',
    spokenFr: spoken,
    displayAnswer: ans,
    inputAccepted: [ans, `${h}:${pad2(m)}`, `${h}h${pad2(m)}`, `${pad2(h)}h${pad2(m)}`],
    options,
    correctIndex,
    hintZh: `法国常用 24 小时制报时，注意区分 quinze (15) / cinquante (50)、et quart (一刻) / et demi(e) (半)。`,
  };
}

function makeDateQuestion(): NumberDrillQuestion {
  const monthIdx = randInt(0, 11);
  const maxDay = monthIdx === 1 ? 28 : [3, 5, 8, 10].includes(monthIdx) ? 30 : 31;
  const day = [1, 11, 14, 15, 17, 18, 19, 21, 25, 28, randInt(2, maxDay)][randInt(0, 10)];
  const includeYear = Math.random() > 0.45;
  const year = includeYear ? [1998, 2005, 2019, 2024, 2026, 2027][randInt(0, 5)] : null;
  const dayFr = day === 1 ? 'premier' : numberToFrench(day);
  const spoken = `Nous sommes le ${dayFr} ${MONTHS_FR[monthIdx]}${year ? ` ${numberToFrench(year)}` : ''}.`;

  const ans = year ? `${year}/${pad2(monthIdx + 1)}/${pad2(day)}` : `${monthIdx + 1}月${day}日`;
  const altMonth1 = ((monthIdx + 1) % 12) + 1;
  const altMonth2 = ((monthIdx + 11) % 12) + 1;
  const altDay1 = Math.max(1, Math.min(28, day + (day < 20 ? 10 : -10)));
  const altDay2 = day === 1 ? 2 : Math.max(1, day - 1);

  const distractors = year
    ? [
        `${year}/${pad2(altMonth1)}/${pad2(day)}`,
        `${year}/${pad2(monthIdx + 1)}/${pad2(altDay1)}`,
        `${year - 1}/${pad2(monthIdx + 1)}/${pad2(day)}`,
        `${year}/${pad2(altMonth2)}/${pad2(altDay2)}`,
      ]
    : [
        `${altMonth1}月${day}日`,
        `${monthIdx + 1}月${altDay1}日`,
        `${altMonth2}月${altDay2}日`,
        `${monthIdx + 1}月${Math.min(28, day + 3)}日`,
      ];

  const { options, correctIndex } = uniqueOptions(ans, distractors);
  const inputAccepted = year
    ? [ans, `${year}-${pad2(monthIdx + 1)}-${pad2(day)}`, `${day}/${monthIdx + 1}/${year}`, `${pad2(day)}/${pad2(monthIdx + 1)}/${year}`]
    : [ans, `${monthIdx + 1}/${day}`, `${day}/${monthIdx + 1}`, `${pad2(monthIdx + 1)}-${pad2(day)}`];

  return {
    id: `date-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: 'dates',
    categoryLabel: '日期与年份',
    spokenFr: spoken,
    displayAnswer: ans,
    inputAccepted,
    options,
    correctIndex,
    hintZh: `每月 1 号固定读 le premier（不用 un）；本月是 ${MONTHS_FR[monthIdx]}（${monthIdx + 1} 月）。`,
  };
}

function makePriceOrPhoneQuestion(): NumberDrillQuestion {
  const isPrice = Math.random() > 0.45;
  if (isPrice) {
    const euros = randInt(12, 195);
    const centsPool = [0, 20, 50, 75, 80, 90, 95];
    const cents = centsPool[randInt(0, centsPool.length - 1)];
    const spoken =
      cents === 0
        ? `Ça coûte ${numberToFrench(euros)} euros.`
        : `Ça coûte ${numberToFrench(euros)} euros ${numberToFrench(cents)}.`;
    const ans = `${euros},${pad2(cents)} €`;
    const distractors = [
      `${euros + 10},${pad2(cents)} €`,
      `${Math.max(1, euros - 10)},${pad2(cents)} €`,
      `${euros},${pad2(cents === 90 ? 80 : cents === 50 ? 15 : 50)} €`,
      `${euros + 2},${pad2(cents)} €`,
    ];
    const { options, correctIndex } = uniqueOptions(ans, distractors);
    return {
      id: `price-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'prices_phones',
      categoryLabel: '价格听辨 (€)',
      spokenFr: spoken,
      displayAnswer: ans,
      inputAccepted: [ans, `${euros},${pad2(cents)}`, `${euros}.${pad2(cents)}`, `${euros}.${pad2(cents)}€`],
      options,
      correctIndex,
      hintZh: `欧元口语直接读“euros + 欧分数”（如 ${cents || '整欧元'}）。`,
    };
  }

  // French phone number (5 two-digit chunks starting with 06 or 07)
  const prefix = Math.random() > 0.5 ? 6 : 7;
  const chunks = [prefix, randInt(12, 98), randInt(12, 98), randInt(12, 98), randInt(12, 98)];
  const spoken = `Mon numéro est le zéro ${numberToFrench(prefix)}, ${chunks
    .slice(1)
    .map((c) => numberToFrench(c))
    .join(', ')}.`;
  const fmt = (arr: number[]) => arr.map((c) => pad2(c)).join(' ');
  const ans = fmt(chunks);
  const d1 = fmt([chunks[0], Math.min(99, chunks[1] + 10), chunks[2], chunks[3], chunks[4]]);
  const d2 = fmt([chunks[0], chunks[1], Math.max(10, chunks[2] - 10), chunks[3], chunks[4]]);
  const d3 = fmt([chunks[0], chunks[1], chunks[2], chunks[4], chunks[3]]);
  const d4 = fmt([prefix === 6 ? 7 : 6, chunks[1], chunks[2], chunks[3], chunks[4]]);
  const { options, correctIndex } = uniqueOptions(ans, [d1, d2, d3, d4]);

  return {
    id: `phone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: 'prices_phones',
    categoryLabel: '电话号码听辨',
    spokenFr: spoken,
    displayAnswer: ans,
    inputAccepted: [ans, chunks.map((c) => pad2(c)).join('')],
    options,
    correctIndex,
    hintZh: '法国手机号固定 10 位，按“两位一组”连读，以 06 或 07 开头。',
  };
}

export function generateNumberDrill(category: NumberDrillCategory = 'all'): NumberDrillQuestion {
  const cat =
    category === 'all'
      ? (['numbers', 'time', 'dates', 'prices_phones'][randInt(0, 3)] as Exclude<NumberDrillCategory, 'all'>)
      : category;

  if (cat === 'numbers') return makeTrickyNumber();
  if (cat === 'time') return makeTimeQuestion();
  if (cat === 'dates') return makeDateQuestion();
  return makePriceOrPhoneQuestion();
}
