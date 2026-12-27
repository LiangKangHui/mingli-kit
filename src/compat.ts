import { baziChart } from './bazi';
import { zodiacChemistry, type ZodiacChemistry } from './compat-lite';
import { dayMasterStrength } from './score';
import type { BirthProfile, WuXing } from './types';
import { WUXING, isGanHe, relationTo, zhiRelations, type Relation, type ZhiRelation } from './wuxing';
import { zodiacSign, type ZodiacSign } from './zodiac';

export type CompatLabel = '最佳拍档' | '欢喜冤家' | '互补搭子' | '同频玩伴' | '细水长流' | '慢热磨合';

export interface CompatPerson {
  dayPillar: string;
  dayMasterWuXing: WuXing;
  zodiac: ZodiacSign;
  /** 五行力量占比 */
  share: Record<WuXing, number>;
  favorable: WuXing[];
  /** 能给对方补上的五行：对方喜用，且自己占比不低于两成 */
  gives: WuXing[];
}

export interface Compatibility {
  mode: 'full';
  /** 0–100，交换两人顺序结果不变 */
  score: number;
  label: CompatLabel;
  people: [CompatPerson, CompatPerson];
  elements: { score: number; text: string };
  dayPillar: {
    score: number;
    /** 日干是否五合 */
    ganHe: boolean;
    /** 第二人日干相对第一人的生克 */
    ganRelation: Relation;
    zhi: ZhiRelation[];
    text: string;
  };
  zodiac: ZodiacChemistry;
  strengths: string[];
  /** 相处雷区 */
  pitfalls: string[];
  tips: string[];
  /** 任一方时辰未知时为 true，五行占比按三柱估算 */
  approximate: boolean;
}

const GAN_SCORE: Record<Relation, number> = { 同我: 2, 我生: 8, 生我: 8, 我克: -4, 克我: -4 };
const ZHI_SCORE: Record<ZhiRelation, number> = { 六合: 16, 三合: 12, 六冲: -14, 相刑: -8, 六害: -8 };
const ZHI_TEXT: Record<ZhiRelation, string> = {
  六合: '日支六合，相处自然贴近',
  三合: '日支半合，目标容易一致',
  六冲: '日支相冲，节奏一快一慢',
  相刑: '日支相刑，容易在小事上较劲',
  六害: '日支相害，误会多半来自没说清楚',
};
const ZHI_PITFALL: Partial<Record<ZhiRelation, string>> = {
  六冲: '临时改计划最容易吵起来',
  相刑: '同一件小事反复翻旧账',
  六害: '听别人转述，不如当面问',
};
const clamp = (n: number, lo = 0, hi = 100) => Math.round(Math.max(lo, Math.min(hi, n)));

export interface CompatOptions {
  /** 文案里两个人的称呼，默认「你」「TA」 */
  names?: [string, string];
}

/** 双人磁场：五行互补（40%）、日柱合冲（35%）、星座元素（25%） */
export function compatibility(a: BirthProfile, b: BirthProfile, options: CompatOptions = {}): Compatibility {
  const [nameA, nameB] = options.names ?? ['你', 'TA'];
  const charts = [baziChart(a), baziChart(b)] as const;
  const strengths = [dayMasterStrength(charts[0]), dayMasterStrength(charts[1])] as const;
  const signs = [zodiacSign(a.birth), zodiacSign(b.birth)] as const;

  const receives = (me: 0 | 1) =>
    WUXING.reduce((sum, w) => sum + strengths[me].favor[w] * strengths[me ? 0 : 1].share[w], 0);
  const gives = (me: 0 | 1) =>
    strengths[me ? 0 : 1].favorable.filter((w) => strengths[me].share[w] >= 0.2);
  const person = (me: 0 | 1): CompatPerson => ({
    dayPillar: charts[me].pillars.day.ganZhi,
    dayMasterWuXing: charts[me].dayMasterWuXing,
    zodiac: signs[me],
    share: strengths[me].share,
    favorable: strengths[me].favorable,
    gives: gives(me),
  });
  const people: [CompatPerson, CompatPerson] = [person(0), person(1)];

  const elementScore = clamp(62 + ((receives(0) + receives(1)) / 2) * 90, 15, 98);
  const [toB, toA] = [people[0].gives, people[1].gives];
  const elementText = toA.length && toB.length
    ? `${nameA}带来${toB.join('、')}，${nameB}带来${toA.join('、')}，互相补位`
    : toA.length || toB.length
      ? `${toA.length ? nameB : nameA}更多地在补对方的${(toA.length ? toA : toB).join('、')}`
      : '五行结构相近，懂彼此，也容易缺同一块';

  const [dayA, dayB] = [charts[0].pillars.day, charts[1].pillars.day];
  const ganHe = isGanHe(dayA.gan, dayB.gan);
  const ganRelation = relationTo(dayA.ganWuXing, dayB.ganWuXing);
  const zhi = zhiRelations(dayA.zhi, dayB.zhi);
  const dayScore = clamp(
    60 + (ganHe ? 18 : GAN_SCORE[ganRelation]) + zhi.reduce((s, r) => s + ZHI_SCORE[r], 0) + (dayA.zhi === dayB.zhi ? 4 : 0),
    15, 98,
  );
  const ganText = ganHe
    ? `日干${dayA.gan}${dayB.gan}相合，天然有吸引力`
    : ganRelation === '同我'
      ? '日主同类，想法接近'
      : ganRelation === '我生' || ganRelation === '生我'
        ? '日主相生，一方自然照顾另一方'
        : '日主相克，互相推着对方变强';

  const zodiac = zodiacChemistry(signs[0], signs[1]);
  const score = clamp(elementScore * 0.4 + dayScore * 0.35 + zodiac.score * 0.25);

  const friction = zhi.some((r) => ZHI_PITFALL[r]) || (!ganHe && (ganRelation === '我克' || ganRelation === '克我'));
  const attraction = ganHe || zhi.includes('六合') || zodiac.score >= 75 || elementScore >= 70;
  const label: CompatLabel =
    score >= 76 ? '最佳拍档'
      : friction && attraction ? '欢喜冤家'
        : elementScore >= 70 ? '互补搭子'
          : zodiac.score >= 78 || ganRelation === '同我' ? '同频玩伴'
            : score < 55 ? '慢热磨合' : '细水长流';

  const pitfalls = zhi.flatMap((r) => ZHI_PITFALL[r] ?? []);
  if (!ganHe && (ganRelation === '我克' || ganRelation === '克我')) pitfalls.push('关心说出口时，别变成指挥');
  return {
    mode: 'full',
    score,
    label,
    people,
    elements: { score: elementScore, text: elementText },
    dayPillar: { score: dayScore, ganHe, ganRelation, zhi, text: [ganText, ...zhi.map((r) => ZHI_TEXT[r])].join('；') },
    zodiac,
    strengths: [zodiac.spark, ...(ganHe ? ['第一眼就有好感'] : []), ...(zhi.includes('六合') || zhi.includes('三合') ? ['一起做事很省力'] : [])],
    pitfalls: [...pitfalls, zodiac.pitfall],
    tips: [zodiac.tip],
    approximate: charts.some((c) => c.hourUnknown),
  };
}
