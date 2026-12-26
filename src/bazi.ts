import LunarJS from 'lunar-javascript';
import type { BirthProfile, WuXing } from './types';
import { formatTime, resolveBirthTime } from './time';
import { WUXING, wuxingOf } from './wuxing';

const { Solar } = LunarJS;

export interface Pillar {
  /** 干支，如 `庚午` */
  ganZhi: string;
  gan: string;
  zhi: string;
  ganWuXing: WuXing;
  zhiWuXing: WuXing;
  /** 纳音 */
  naYin: string;
  /** 天干十神（日柱为 `日主`） */
  shiShen: string;
  /** 地支藏干 */
  hiddenGan: string[];
}

export interface DaYun {
  ganZhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
}

export interface BaziChart {
  /** 实际用于排盘的时刻（若提供经度则为真太阳时） */
  solarTime: string;
  lunarDate: string;
  shengXiao: string;
  pillars: { year: Pillar; month: Pillar; day: Pillar; hour: Pillar };
  /** 日主（日干） */
  dayMaster: string;
  dayMasterWuXing: WuXing;
  /** 四柱八字中五行出现的次数（只计天干、地支本气，不计藏干） */
  wuxingCount: Record<WuXing, number>;
  /** 缺失的五行 */
  missing: WuXing[];
  /** 起运年龄（虚岁） */
  yunStartAge: number;
  daYun: DaYun[];
}

type Pos = 'Year' | 'Month' | 'Day' | 'Time';

function pillar(ec: any, pos: Pos): Pillar {
  const gan: string = ec[`get${pos}Gan`]();
  const zhi: string = ec[`get${pos}Zhi`]();
  return {
    ganZhi: gan + zhi,
    gan,
    zhi,
    ganWuXing: wuxingOf(gan),
    zhiWuXing: wuxingOf(zhi),
    naYin: ec[`get${pos}NaYin`](),
    shiShen: ec[`get${pos}ShiShenGan`](),
    hiddenGan: ec[`get${pos}HideGan`](),
  };
}

/** 八字排盘 */
export function baziChart(profile: BirthProfile): BaziChart {
  const t = resolveBirthTime(profile);
  const lunar = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute, 0).getLunar();
  const ec = lunar.getEightChar();
  // 流派 2：晚子时（23:00 后）日柱算当天，这是多数排盘软件的默认做法
  ec.setSect(2);

  const pillars = {
    year: pillar(ec, 'Year'),
    month: pillar(ec, 'Month'),
    day: pillar(ec, 'Day'),
    hour: pillar(ec, 'Time'),
  };

  const wuxingCount = Object.fromEntries(WUXING.map((w) => [w, 0])) as Record<WuXing, number>;
  for (const p of Object.values(pillars)) {
    wuxingCount[p.ganWuXing]++;
    wuxingCount[p.zhiWuXing]++;
  }

  const yun = ec.getYun(profile.gender === 'male' ? 1 : 0);
  const daYun: DaYun[] = yun
    .getDaYun(9)
    .filter((d: any) => d.getGanZhi())
    .map((d: any) => ({
      ganZhi: d.getGanZhi(),
      startAge: d.getStartAge(),
      endAge: d.getEndAge(),
      startYear: d.getStartYear(),
      endYear: d.getEndYear(),
    }));

  return {
    solarTime: formatTime(t),
    lunarDate: `${lunar.getYearInChinese()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${lunar.getTimeZhi()}时`,
    shengXiao: lunar.getYearShengXiaoExact(),
    pillars,
    dayMaster: pillars.day.gan,
    dayMasterWuXing: pillars.day.ganWuXing,
    wuxingCount,
    missing: WUXING.filter((w) => wuxingCount[w] === 0),
    yunStartAge: daYun[0]?.startAge ?? 0,
    daYun,
  };
}
