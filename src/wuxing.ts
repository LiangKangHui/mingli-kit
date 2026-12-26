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
