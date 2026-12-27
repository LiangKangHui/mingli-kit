import { baziChart, type BaziChart, type DaYun } from './bazi';
import { TEN_GODS } from './data/tengod';
import { BASE_SCORE, dayMasterStrength, scoreTransit } from './score';
import type { BirthProfile } from './types';
import { GAN, ZHI, yearGanZhi, zhiRelations, type TenGod } from './wuxing';

/** 一根 K 线，四个值均为 0–100 */
export interface Candle {
  open: number;
  close: number;
  high: number;
  low: number;
}

export interface KlineTheme {
  tenGod: TenGod;
  title: string;
  keywords: string[];
}

export interface KlineYear extends Candle {
  year: number;
  /** 虚岁 */
  age: number;
  ganZhi: string;
  theme: KlineTheme;
  /** 收盘值的 5 年、10 年均线；年数不足时为 null */
  ma5: number | null;
  ma10: number | null;
}

export interface KlineDecade extends Candle {
  daYun: DaYun;
  theme: KlineTheme;
  /** 与全部大运的平均水平相比：顺风期、平稳期、蛰伏期 */
  stage: '顺风期' | '平稳期' | '蛰伏期';
  years: KlineYear[];
}

export interface LifeKline {
  decades: KlineDecade[];
  /** 平均水平最高、最低的大运在 `decades` 中的序号 */
  best: number;
  rest: number;
  /** 时辰未知时为 true：起运年龄按正午估算，可能相差一岁 */
  approximate: boolean;
}

const theme = (tenGod: TenGod): KlineTheme => ({
  tenGod, title: TEN_GODS[tenGod].theme, keywords: TEN_GODS[tenGod].keywords,
});
const r1 = (n: number) => Math.round(n * 10) / 10;
const mean = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length;

/** 某流年十二个月的干支，寅月起（五虎遁） */
function monthsOf(yearGan: string): string[] {
  const start = ((GAN.indexOf(yearGan as (typeof GAN)[number]) % 5) * 2 + 2) % 10;
  return Array.from({ length: 12 }, (_, i) => GAN[(start + i) % 10] + ZHI[(i + 2) % 12]);
}

/** 岁运互动：流年与大运同柱为并临，否则看地支合冲 */
function yunYearDelta(yun: string, year: string): number {
  if (yun === year) return -4;
  const rel = zhiRelations(yun[1], year[1]);
  return (rel.includes('六冲') ? -5 : 0) + (rel.includes('六合') ? 4 : 0) + (rel.includes('三合') ? 3 : 0);
}

/**
 * 人生 K 线：大运定底色，流年定收盘，流月定高低点。
 *
 * - 年线：开盘 = 上一年收盘；收盘 = 大运 45% + 流年 55% + 岁运互动；
 *   最高、最低取流月带来的上下摆幅。
 * - 大运线：由所含年线聚合（首年开、末年收、区间最高最低）。
 * - 大运前五年偏重天干，后五年偏重地支。
 */
export function lifeKline(profile: BirthProfile, options: { chart?: BaziChart } = {}): LifeKline {
  const chart = options.chart ?? baziChart(profile);
  const strength = dayMasterStrength(chart);

  const yearClose = (year: number, yun?: { ganZhi: string; index: number }) => {
    const gz = yearGanZhi(year);
    const own = scoreTransit(chart, strength, gz).score;
    if (!yun) return own * 0.55 + BASE_SCORE * 0.45;
    const first = yun.index < 5;
    const base = scoreTransit(chart, strength, yun.ganZhi, {
      ganWeight: first ? 1.4 : 0.6, zhiWeight: first ? 0.6 : 1.4,
    }).score;
    return base * 0.45 + own * 0.55 + yunYearDelta(yun.ganZhi, gz);
  };

  const closes: number[] = [];
  let prev = chart.daYun.length ? yearClose(chart.daYun[0].startYear - 1) : BASE_SCORE;
  const decades = chart.daYun.map((daYun): Omit<KlineDecade, 'stage'> => {
    const years = Array.from({ length: daYun.endYear - daYun.startYear + 1 }, (_, index): KlineYear => {
      const year = daYun.startYear + index;
      const ganZhi = yearGanZhi(year);
      const yearly = scoreTransit(chart, strength, ganZhi);
      const close = Math.max(5, Math.min(98, yearClose(year, { ganZhi: daYun.ganZhi, index })));
      const months = monthsOf(ganZhi[0]).map((m) => scoreTransit(chart, strength, m).score);
      const avg = mean(months);
      const open = prev;
      prev = close;
      closes.push(close);
      const ma = (n: number) => (closes.length < n ? null : r1(mean(closes.slice(-n))));
      return {
        year,
        age: daYun.startAge + index,
        ganZhi,
        open: r1(open),
        close: r1(close),
        high: r1(Math.min(100, Math.max(open, close) + (Math.max(...months) - avg) * 0.25)),
        low: r1(Math.max(0, Math.min(open, close) - (avg - Math.min(...months)) * 0.25)),
        theme: theme(yearly.tenGod),
        ma5: ma(5),
        ma10: ma(10),
      };
    });
    return {
      daYun,
      open: years[0].open,
      close: years[years.length - 1].close,
      high: Math.max(...years.map((y) => y.high)),
      low: Math.min(...years.map((y) => y.low)),
      theme: theme(scoreTransit(chart, strength, daYun.ganZhi).tenGod),
      years,
    };
  });

  const levels = decades.map((d) => mean(d.years.map((y) => y.close)));
  const avg = levels.length ? mean(levels) : BASE_SCORE;
  return {
    decades: decades.map((d, i) => ({
      ...d, stage: levels[i] > avg + 3 ? '顺风期' : levels[i] < avg - 3 ? '蛰伏期' : '平稳期',
    })),
    best: levels.indexOf(Math.max(...levels)),
    rest: levels.indexOf(Math.min(...levels)),
    approximate: chart.hourUnknown,
  };
}
