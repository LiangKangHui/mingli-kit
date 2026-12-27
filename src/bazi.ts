import LunarJS from 'lunar-javascript';
import type { BirthProfile, WuXing } from './types';
import { formatDate, formatTime, isHourUnknown, resolveBirthTime } from './time';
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
  /** 实际用于排盘的时刻（若提供经度则为真太阳时）；时辰未知时只有日期 */
  solarTime: string;
  lunarDate: string;
  shengXiao: string;
  /** 时辰未知时 `hour` 为 null */
  pillars: { year: Pillar; month: Pillar; day: Pillar; hour: Pillar | null };
  hourUnknown: boolean;
  /** 出生当天正逢换月（节）或立春、时辰又未知时，这些柱可能差一位，应提示用户补时辰 */
  uncertainPillars: Array<'year' | 'month'>;
  /** 日主（日干） */
  dayMaster: string;
  dayMasterWuXing: WuXing;
  /** 各柱中五行出现的次数（只计天干、地支本气，不计藏干）；时辰未知时合计为 6 */
  wuxingCount: Record<WuXing, number>;
  /** 缺失的五行 */
  missing: WuXing[];
  /** 起运年龄（虚岁）；时辰未知时按正午估算，可能相差一岁 */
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
  const hourUnknown = isHourUnknown(profile);
  const t = resolveBirthTime(profile);
  const lunar = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute, 0).getLunar();
  const ec = lunar.getEightChar();
  // 流派 2：晚子时（23:00 后）日柱算当天，这是多数排盘软件的默认做法
  ec.setSect(2);

  const pillars = {
    year: pillar(ec, 'Year'),
    month: pillar(ec, 'Month'),
    day: pillar(ec, 'Day'),
    hour: hourUnknown ? null : pillar(ec, 'Time'),
  };

  const wuxingCount = Object.fromEntries(WUXING.map((w) => [w, 0])) as Record<WuXing, number>;
  for (const p of Object.values(pillars)) {
    if (!p) continue;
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

  const uncertainPillars: BaziChart['uncertainPillars'] = [];
  if (hourUnknown) {
    const edge = (h: number, m: number) => Solar.fromYmdHms(t.year, t.month, t.day, h, m, 0).getLunar().getEightChar();
    const from = edge(0, 0);
    const to = edge(23, 59);
    if (from.getYear() !== to.getYear()) uncertainPillars.push('year');
    if (from.getMonth() !== to.getMonth()) uncertainPillars.push('month');
  }

  return {
    solarTime: hourUnknown ? formatDate(t) : formatTime(t),
    lunarDate: `${lunar.getYearInChinese()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}${hourUnknown ? '' : ` ${lunar.getTimeZhi()}时`}`,
    shengXiao: lunar.getYearShengXiaoExact(),
    pillars,
    hourUnknown,
    uncertainPillars,
    dayMaster: pillars.day.gan,
    dayMasterWuXing: pillars.day.ganWuXing,
    wuxingCount,
    missing: WUXING.filter((w) => wuxingCount[w] === 0),
    yunStartAge: daYun[0]?.startAge ?? 0,
    daYun,
  };
}
