import type { WuXing } from './types';

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export const WUXING: WuXing[] = ['木', '火', '土', '金', '水'];

const GAN_WX: Record<string, WuXing> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
};
const ZHI_WX: Record<string, WuXing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

export function wuxingOf(ganOrZhi: string): WuXing {
  const wx = GAN_WX[ganOrZhi] ?? ZHI_WX[ganOrZhi];
  if (!wx) throw new Error(`不是天干或地支：${ganOrZhi}`);
  return wx;
}

/** 五行相生：木→火→土→金→水→木 */
export const generates = (a: WuXing): WuXing => WUXING[(WUXING.indexOf(a) + 1) % 5];
/** 五行相克：木→土→水→火→金→木 */
export const controls = (a: WuXing): WuXing => WUXING[(WUXING.indexOf(a) + 2) % 5];

/** 以日主（me）为参照，other 与它的关系 */
export type Relation = '同我' | '我生' | '我克' | '克我' | '生我';

export function relationTo(me: WuXing, other: WuXing): Relation {
  if (me === other) return '同我';
  if (generates(me) === other) return '我生';
  if (controls(me) === other) return '我克';
  if (controls(other) === me) return '克我';
  return '生我';
}

/** 地支六冲、六合 */
const CHONG: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};
const HE: Record<string, string> = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
};
export const isChong = (a: string, b: string) => CHONG[a] === b;
export const isHe = (a: string, b: string) => HE[a] === b;

/** 地支六害 */
const HAI: Record<string, string> = {
  子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅',
  卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉',
};
export const isHai = (a: string, b: string) => HAI[a] === b;

/** 地支相刑：寅巳申、丑戌未两组三刑（取其二即算），子卯相刑，辰午酉亥自刑 */
const XING_GROUPS = ['寅巳申', '丑戌未', '子卯'];
export const isXing = (a: string, b: string) =>
  a === b ? '辰午酉亥'.includes(a) : XING_GROUPS.some((g) => g.includes(a) && g.includes(b));

/** 地支三合局（两支同局即算半合） */
const SAN_HE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];
export const isSanHe = (a: string, b: string) => a !== b && SAN_HE.some((g) => g.includes(a) && g.includes(b));

/** 天干五合：甲己、乙庚、丙辛、丁壬、戊癸 */
export const isGanHe = (a: string, b: string) =>
  Math.abs(GAN.indexOf(a as (typeof GAN)[number]) - GAN.indexOf(b as (typeof GAN)[number])) === 5;

export type ZhiRelation = '六合' | '三合' | '六冲' | '相刑' | '六害';

/** 两个地支之间的合冲刑害；可能同时成立多种（如寅巳既刑又害），按影响从大到小排列 */
export function zhiRelations(a: string, b: string): ZhiRelation[] {
  const out: ZhiRelation[] = [];
  if (isChong(a, b)) out.push('六冲');
  if (isHe(a, b)) out.push('六合');
  if (isSanHe(a, b)) out.push('三合');
  if (isXing(a, b)) out.push('相刑');
  if (isHai(a, b)) out.push('六害');
  return out;
}

const isYang = (gan: string) => GAN.indexOf(gan as (typeof GAN)[number]) % 2 === 0;

export type TenGod =
  | '比肩' | '劫财' | '食神' | '伤官' | '偏财' | '正财' | '七杀' | '正官' | '偏印' | '正印';

const TEN_GOD: Record<Relation, [same: TenGod, different: TenGod]> = {
  同我: ['比肩', '劫财'],
  我生: ['食神', '伤官'],
  我克: ['偏财', '正财'],
  克我: ['七杀', '正官'],
  生我: ['偏印', '正印'],
};

/** 天干 gan 相对日主的十神 */
export function tenGodOf(dayMaster: string, gan: string): TenGod {
  return TEN_GOD[relationTo(wuxingOf(dayMaster), wuxingOf(gan))][isYang(dayMaster) === isYang(gan) ? 0 : 1];
}

/** 六十甲子：公历年对应的流年干支（以立春换年） */
export const yearGanZhi = (year: number): string => GAN[(((year - 4) % 10) + 10) % 10] + ZHI[(((year - 4) % 12) + 12) % 12];

const HIDDEN: Record<string, string> = {
  子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊',
  午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲',
};
const HIDDEN_WEIGHT = [[1], [0.7, 0.3], [0.6, 0.3, 0.1]];

/** 地支藏干及权重（本气、中气、余气），权重合计为 1 */
export function hiddenGanWeights(zhi: string): Array<{ gan: string; weight: number }> {
  const gans = [...HIDDEN[zhi]];
  return gans.map((gan, i) => ({ gan, weight: HIDDEN_WEIGHT[gans.length - 1][i] }));
}

export const WUXING_COLORS: Record<WuXing, string[]> = {
  木: ['绿色', '青色'],
  火: ['红色', '紫色'],
  土: ['黄色', '棕色'],
  金: ['白色', '金色'],
  水: ['黑色', '蓝色'],
};
/** 河图数 */
export const WUXING_NUMBERS: Record<WuXing, number[]> = {
  水: [1, 6], 火: [2, 7], 木: [3, 8], 金: [4, 9], 土: [5, 0],
};
