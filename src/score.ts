import type { BaziChart } from './bazi';
import { TEN_GODS } from './data/tengod';
import type { WuXing } from './types';
import {
  WUXING, controls, generates, hiddenGanWeights, isGanHe, relationTo, tenGodOf, wuxingOf, zhiRelations,
  type Relation, type TenGod, type ZhiRelation,
} from './wuxing';

/** 五行在某月令中的状态 */
export type SeasonState = '旺' | '相' | '休' | '囚' | '死';

/** 月令旺衰：当令者旺，令生者相，生令者休，克令者囚，令克者死 */
export function seasonState(wx: WuXing, monthZhi: string): SeasonState {
  const ling = wuxingOf(monthZhi);
  if (wx === ling) return '旺';
  if (generates(ling) === wx) return '相';
  if (generates(wx) === ling) return '休';
  if (controls(wx) === ling) return '囚';
  return '死';
}

const SEASON_FACTOR: Record<SeasonState, number> = { 旺: 1.3, 相: 1.15, 休: 1, 囚: 0.85, 死: 0.7 };

export interface DayMasterStrength {
  /** 同我、生我的力量占全局（不含日干自身）的比例，0–1 */
  ratio: number;
  level: '偏强' | '中和' | '偏弱';
  /** 日主在出生月令中的状态 */
  season: SeasonState;
  /** 五行力量占比，合计为 1（月令加权、计入藏干） */
  share: Record<WuXing, number>;
  /** 各五行的喜忌程度，-1（忌）… 1（喜） */
  favor: Record<WuXing, number>;
  /** 基础喜用神：最有助于平衡的一到两个五行，按喜用程度排列 */
  favorable: WuXing[];
  /** 忌神：最容易加重失衡的一到两个五行 */
  unfavorable: WuXing[];
}

/** 身强时各类五行的喜忌系数；身弱时取反 */
const STRONG_FAVOR: Record<Relation, number> = { 同我: -1, 生我: -0.9, 我生: 0.9, 我克: 1, 克我: 0.7 };
/** 各柱权重：月令最重，日支次之 */
const GAN_WEIGHT = { year: 0.8, month: 1, hour: 1 };
const ZHI_WEIGHT = { year: 0.8, month: 2.4, day: 1.2, hour: 1 };
/** 比例达到此值视为中和，两侧各 0.2 过渡到完全偏强或偏弱 */
const NEUTRAL_RATIO = 0.43;

const clampTo = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const round = (n: number, digits = 0) => Number(n.toFixed(digits)) + 0;

/**
 * 日主强弱与基础喜用神（扶抑法）：强则宜泄耗克，弱则宜生扶，再按五行多寡补缺。
 * 不处理从格、化气格与调候，适合作大众产品的倾向参考。
 */
export function dayMasterStrength(chart: BaziChart): DayMasterStrength {
  const me = chart.dayMasterWuXing;
  const power = Object.fromEntries(WUXING.map((w) => [w, 0])) as Record<WuXing, number>;
  for (const [pos, p] of Object.entries(chart.pillars) as Array<[keyof typeof ZHI_WEIGHT, BaziChart['pillars']['hour']]>) {
    if (!p) continue;
    if (pos !== 'day') power[p.ganWuXing] += GAN_WEIGHT[pos];
    for (const h of hiddenGanWeights(p.zhi)) power[wuxingOf(h.gan)] += ZHI_WEIGHT[pos] * h.weight;
  }
  const total = WUXING.reduce((s, w) => s + power[w], 0);
  const support = WUXING.filter((w) => ['同我', '生我'].includes(relationTo(me, w)));
  const ratio = support.reduce((s, w) => s + power[w], 0) / total;
  const tilt = clampTo((ratio - NEUTRAL_RATIO) / 0.2, -1, 1);

  const share = Object.fromEntries(WUXING.map((w) => [w, round(power[w] / total, 3)])) as Record<WuXing, number>;
  const favor = Object.fromEntries(
    WUXING.map((w) => [w, round(clampTo(tilt * STRONG_FAVOR[relationTo(me, w)] + (0.2 - power[w] / total) * 1.5, -1, 1), 2)]),
  ) as Record<WuXing, number>;
  const ranked = [...WUXING].sort((a, b) => favor[b] - favor[a]);
  return {
    ratio: round(ratio, 3),
    level: tilt > 0.35 ? '偏强' : tilt < -0.35 ? '偏弱' : '中和',
    season: seasonState(me, chart.pillars.month.zhi),
    share,
    favor,
    favorable: ranked.slice(0, 2).filter((w, i) => i === 0 || favor[w] > 0.15),
    unfavorable: ranked.slice(-2).reverse().filter((w, i) => i === 0 || favor[w] < -0.15),
  };
}

/** 分数的一项来源，用来回答「为什么是这个结果」 */
export interface ScorePart {
  factor: '天干' | '地支' | '十神' | '日支' | '月支' | '年支' | '天干五合' | '岁运';
  text: string;
  delta: number;
}

export interface TransitScore {
  /** 0–100，60 上下为平 */
  score: number;
  tenGod: TenGod;
  /** 与出生日支的合冲刑害 */
  dayBranch: ZhiRelation[];
  parts: ScorePart[];
}

export const BASE_SCORE = 60;

const TEN_GOD_DELTA: Record<TenGod, number> = {
  比肩: 0, 劫财: -2, 食神: 3, 伤官: -1, 偏财: 1, 正财: 2, 七杀: -3, 正官: 2, 偏印: -1, 正印: 3,
};
const ZHI_DELTA: Record<ZhiRelation, number> = { 六冲: -9, 六合: 7, 三合: 5, 相刑: -5, 六害: -4 };
/** 出生日支影响最直接，月支、年支依次减弱 */
const BRANCHES = [['day', '日支', 1], ['month', '月支', 0.5], ['year', '年支', 0.35]] as const;

export interface TransitOptions {
  /** 所在月令的地支；传入后按旺相休囚死缩放五行力度（日运用） */
  monthZhi?: string;
  /** 天干、地支的侧重，默认各 1 */
  ganWeight?: number;
  zhiWeight?: number;
}

/** 一组外来干支（日、月、流年或大运）对命局的作用，所有计分都可从 parts 还原 */
export function scoreTransit(
  chart: BaziChart, strength: DayMasterStrength, ganZhi: string, options: TransitOptions = {},
): TransitScore {
  const [gan, zhi] = [...ganZhi];
  const { monthZhi, ganWeight = 1, zhiWeight = 1 } = options;
  const force = (wx: WuXing) => strength.favor[wx] * (monthZhi ? SEASON_FACTOR[seasonState(wx, monthZhi)] : 1);
  const like = (n: number) => (n > 0.15 ? '有助平衡' : n < -0.15 ? '会加重失衡' : '影响不大');
  const parts: ScorePart[] = [];
  const add = (factor: ScorePart['factor'], text: string, delta: number) => {
    if (round(delta, 1)) parts.push({ factor, text, delta: round(delta, 1) });
  };

  const tenGod = tenGodOf(chart.dayMaster, gan);
  const ganForce = force(wuxingOf(gan));
  add('天干', `${gan}属${wuxingOf(gan)}，对你${like(ganForce)}`, ganForce * 11 * ganWeight);
  const zhiForce = hiddenGanWeights(zhi).reduce((s, h) => s + force(wuxingOf(h.gan)) * h.weight, 0);
  add('地支', `${zhi}中藏${hiddenGanWeights(zhi).map((h) => h.gan).join('')}，对你${like(zhiForce)}`, zhiForce * 13 * zhiWeight);
  add('十神', `${gan}是你的${tenGod}，主${TEN_GODS[tenGod].keywords[0]}`, TEN_GOD_DELTA[tenGod] * ganWeight);
  if (isGanHe(gan, chart.dayMaster)) add('天干五合', `${gan}与日主${chart.dayMaster}相合`, 4 * ganWeight);
  for (const [pos, label, weight] of BRANCHES) {
    const own = chart.pillars[pos].zhi;
    for (const rel of zhiRelations(zhi, own)) {
      add(label, `${zhi}与${label}${own}${rel === '三合' ? '半合' : rel}`, ZHI_DELTA[rel] * weight * zhiWeight);
    }
  }

  const score = BASE_SCORE + parts.reduce((s, p) => s + p.delta, 0);
  return { score: clampTo(Math.round(score), 5, 98), tenGod, dayBranch: zhiRelations(zhi, chart.pillars.day.zhi), parts };
}
