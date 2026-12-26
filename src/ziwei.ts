import { astro } from 'iztro';
import type { BirthProfile } from './types';
import { formatTime, resolveBirthTime } from './time';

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
  solarTime: string;
  /** 命主 */
  soul: string;
  /** 身主 */
  body: string;
  /** 五行局 */
  fiveElementsClass: string;
  palaces: ZiweiPalace[];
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

/** 紫微斗数排盘（基于 iztro） */
export function ziweiChart(profile: BirthProfile): ZiweiChart {
  const t = resolveBirthTime(profile);
  const a = astro.bySolar(
    `${t.year}-${t.month}-${t.day}`,
    hourToTimeIndex(t.hour),
    profile.gender === 'male' ? '男' : '女',
    true,
    'zh-CN',
  );
  return {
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
