import { astro } from 'iztro';
import type { BirthProfile } from './types';
import { formatTime, isHourUnknown, resolveBirthTime } from './time';

export interface ZiweiStar {
  name: string;
  /** 亮度：庙、旺、得、利、平、不、陷 */
  brightness?: string;
  /** 四化：禄、权、科、忌 */
  mutagen?: string;
}

export interface ZiweiPalace {
  name: string;
  ganZhi: string;
  isBodyPalace: boolean;
  majorStars: ZiweiStar[];
  minorStars: ZiweiStar[];
}

export interface ZiweiChart {
  available: true;
  solarTime: string;
  /** 命主 */
  soul: string;
  /** 身主 */
  body: string;
  /** 五行局 */
  fiveElementsClass: string;
  palaces: ZiweiPalace[];
}

/** 时辰未知时的返回：紫微按时辰安命宫，缺时辰排不出盘 */
export interface ZiweiUnavailable {
  available: false;
  reason: 'hourUnknown';
  message: string;
}

/** 小时 → iztro 的时辰序号（0 早子时 … 11 亥时，12 晚子时） */
export function hourToTimeIndex(hour: number): number {
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

const star = (s: any): ZiweiStar => ({
  name: s.name,
  ...(s.brightness ? { brightness: s.brightness } : {}),
  ...(s.mutagen ? { mutagen: s.mutagen } : {}),
});

/** 紫微斗数排盘（基于 iztro）。用 `available` 区分有盘与缺时辰 */
export function ziweiChart(profile: BirthProfile): ZiweiChart | ZiweiUnavailable {
  if (isHourUnknown(profile)) {
    return {
      available: false,
      reason: 'hourUnknown',
      message: '紫微斗数按出生时辰安命宫，补上时辰后才能排盘。',
    };
  }
  const t = resolveBirthTime(profile);
  const a = astro.bySolar(
    `${t.year}-${t.month}-${t.day}`,
    hourToTimeIndex(t.hour),
    profile.gender === 'male' ? '男' : '女',
    true,
    'zh-CN',
  );
  return {
    available: true,
    solarTime: formatTime(t),
    soul: a.soul,
    body: a.body,
    fiveElementsClass: a.fiveElementsClass,
    palaces: a.palaces.map((p: any) => ({
      name: p.name,
      ganZhi: p.heavenlyStem + p.earthlyBranch,
      isBodyPalace: p.isBodyPalace,
      majorStars: p.majorStars.map(star),
      minorStars: p.minorStars.map(star),
    })),
  };
}
