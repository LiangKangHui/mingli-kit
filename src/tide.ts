import LunarJS from 'lunar-javascript';
import { baziChart, type BaziChart } from './bazi';
import { TEN_GODS } from './data/tengod';
import { dayMasterStrength, scoreTransit } from './score';
import { formatDate, parseDateTime } from './time';
import type { BirthProfile } from './types';
import type { TenGod } from './wuxing';

const { Solar } = LunarJS;

/** 波峰、蓄力谷为曲线的转折点，其余为上升浪或退潮 */
export type TidePhase = '上升浪' | '波峰' | '退潮' | '蓄力谷';

export interface TideDay {
  date: string;
  /** 相对查询日的天数，今天为 0 */
  offset: number;
  dayGanZhi: string;
  tenGod: TenGod;
  keyword: string;
  /** 当日分值，与 `dailyFortune().bazi.scores.overall` 一致 */
  score: number;
  /** 潮位：与前后各一天加权平滑后的分值，画曲线用 */
  tide: number;
  phase: TidePhase;
  /** 当天交节气时的节气名 */
  jieQi?: string;
}

export interface TideCurve {
  date: string;
  days: TideDay[];
  /** 查询日，即 `days` 中 offset 为 0 的一项 */
  today: TideDay;
  /** 今天之后（不含今天）潮位最高的一天；`after` 为 0 时为 null */
  nextPeak: TideDay | null;
  /** 整段的潮位最高、最低日 */
  peak: TideDay;
  trough: TideDay;
}

export interface TideOptions {
  /** 往前几天，默认 7 */
  before?: number;
  /** 往后几天，默认 7 */
  after?: number;
  chart?: BaziChart;
}

/** 能量潮汐曲线：以某天为中心的连续日运走势，默认前 7 天、当天、后 7 天 */
export function tideCurve(profile: BirthProfile, date: string, options: TideOptions = {}): TideCurve {
  const { before = 7, after = 7 } = options;
  if (![before, after].every((n) => Number.isInteger(n) && n >= 0 && n <= 366)) {
    throw new Error('before、after 应为 0–366 的整数');
  }
  const chart = options.chart ?? baziChart(profile);
  const strength = dayMasterStrength(chart);
  const t = parseDateTime(date);
  const center = Solar.fromYmd(t.year, t.month, t.day);

  // 两端各多算两天：一天用于平滑，一天用于判断端点的涨落
  const raw = Array.from({ length: before + after + 5 }, (_, i) => {
    const offset = i - before - 2;
    const lunar = center.next(offset).getLunar();
    const s = scoreTransit(chart, strength, lunar.getDayInGanZhi(), { monthZhi: lunar.getMonthZhi() });
    const solar = lunar.getSolar();
    return {
      date: formatDate({ year: solar.getYear(), month: solar.getMonth(), day: solar.getDay() }),
      offset,
      dayGanZhi: lunar.getDayInGanZhi() as string,
      jieQi: lunar.getJieQi() as string,
      ...s,
    };
  });
  const tide = raw.map((d, i) =>
    i === 0 || i === raw.length - 1 ? d.score : (raw[i - 1].score + d.score * 2 + raw[i + 1].score) / 4);

  const phaseAt = (i: number): TidePhase => {
    const rise = tide[i] - tide[i - 1];
    const next = tide[i + 1] - tide[i];
    if (rise > 0 && next <= 0) return '波峰';
    if (rise < 0 && next >= 0) return '蓄力谷';
    return rise > 0 || (rise === 0 && next > 0) ? '上升浪' : '退潮';
  };

  const days = raw.slice(2, -2).map((d, k): TideDay => ({
    date: d.date,
    offset: d.offset,
    dayGanZhi: d.dayGanZhi,
    tenGod: d.tenGod,
    keyword: TEN_GODS[d.tenGod].keywords[0],
    score: d.score,
    tide: Math.round(tide[k + 2] * 10) / 10,
    phase: phaseAt(k + 2),
    ...(d.jieQi ? { jieQi: d.jieQi } : {}),
  }));
  const highest = (list: TideDay[]) => list.reduce((a, b) => (b.tide > a.tide ? b : a));
  const future = days.filter((d) => d.offset > 0);
  return {
    date: formatDate(t),
    days,
    today: days[before],
    nextPeak: future.length ? highest(future) : null,
    peak: highest(days),
    trough: days.reduce((a, b) => (b.tide < a.tide ? b : a)),
  };
}
