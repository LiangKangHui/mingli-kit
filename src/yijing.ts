import LunarJS from 'lunar-javascript';
import { HEXAGRAM_TABLE, TRIGRAMS, type Trigram } from './data/hexagrams';
import { createRng } from './random';
import { parseDateTime } from './time';
import type { RandomOptions } from './types';

const { Solar } = LunarJS;

export { TRIGRAMS, type Trigram };

export interface Hexagram {
  /** 文王卦序 1–64 */
  number: number;
  name: string;
  /** 全称，如 `水雷屯`、`乾为天` */
  fullName: string;
  upper: Trigram;
  lower: Trigram;
  /** 六爻自下而上，1 阳 0 阴 */
  lines: number[];
  summary: string;
}

const byName = new Map(TRIGRAMS.map((t) => [t.name, t]));
const byLines = new Map(TRIGRAMS.map((t) => [t.lines.join(''), t]));

export const HEXAGRAMS: Hexagram[] = HEXAGRAM_TABLE.map(([name, up, low, summary], i) => {
  const upper = byName.get(up)!;
  const lower = byName.get(low)!;
  return {
    number: i + 1,
    name,
    fullName: up === low ? `${up}为${upper.image}` : `${upper.image}${lower.image}${name}`,
    upper,
    lower,
    lines: [...lower.lines, ...upper.lines],
    summary,
  };
});

const hexByLines = new Map(HEXAGRAMS.map((h) => [h.lines.join(''), h]));

/** 由六爻（自下而上）找卦 */
export function hexagramFromLines(lines: number[]): Hexagram {
  const h = hexByLines.get(lines.join(''));
  if (!h || lines.length !== 6) throw new Error(`无效的六爻：${lines.join('')}`);
  return h;
}

export function hexagramFromTrigrams(upper: string, lower: string): Hexagram {
  const u = byName.get(upper);
  const l = byName.get(lower);
  if (!u || !l) throw new Error(`无效的卦名：${upper}/${lower}`);
  return hexagramFromLines([...l.lines, ...u.lines]);
}

/** 爻值：6 老阴（变）、7 少阳、8 少阴、9 老阳（变） */
export type LineValue = 6 | 7 | 8 | 9;

export interface Divination {
  method: 'coins' | 'time' | 'manual';
  question?: string;
  /** 六爻爻值，自下而上 */
  values: LineValue[];
  /** 动爻位置（1–6，自下而上） */
  movingLines: number[];
  /** 本卦 */
  original: Hexagram;
  /** 变卦（无动爻时为 null） */
  changed: Hexagram | null;
}

export function divinationFromValues(
  values: LineValue[],
  method: Divination['method'] = 'manual',
  question?: string,
): Divination {
  if (values.length !== 6 || values.some((v) => ![6, 7, 8, 9].includes(v))) {
    throw new Error('需要 6 个爻值，每个为 6/7/8/9');
  }
  const lines = values.map((v) => v % 2);
  const movingLines = values.flatMap((v, i) => (v === 6 || v === 9 ? [i + 1] : []));
  const changedLines = values.map((v) => (v === 6 ? 1 : v === 9 ? 0 : v % 2));
  return {
    method,
    ...(question ? { question } : {}),
    values,
    movingLines,
    original: hexagramFromLines(lines),
    changed: movingLines.length ? hexagramFromLines(changedLines) : null,
  };
}

/**
 * 金钱卦（六爻起卦）：每次掷三枚硬币，字为 3、背为 2，三枚相加得爻值，
 * 共掷六次，自下而上成卦。
 */
export function castByCoins(options: RandomOptions & { question?: string } = {}): Divination {
  const rng = createRng(options.seed);
  const values = Array.from({ length: 6 }, () => {
    let sum = 0;
    for (let i = 0; i < 3; i++) sum += rng() < 0.5 ? 3 : 2;
    return sum as LineValue;
  });
  return divinationFromValues(values, 'coins', options.question);
}

/**
 * 梅花易数·时间起卦：
 * 上卦 =（年支数 + 农历月 + 农历日）÷ 8 取余；
 * 下卦 =（上述和 + 时支数）÷ 8 取余；动爻 = 下卦的和 ÷ 6 取余。
 * 余数为 0 时分别取 8、6。
 */
export function castByTime(datetime: string, question?: string): Divination {
  const t = parseDateTime(datetime);
  const lunar = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute, 0).getLunar();
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const yearNum = ZHI.indexOf(lunar.getYearZhi()) + 1;
  const hourNum = ZHI.indexOf(lunar.getTimeZhi()) + 1;
  const base = yearNum + Math.abs(lunar.getMonth()) + lunar.getDay();
  const upperNum = base % 8 || 8;
  const lowerNum = (base + hourNum) % 8 || 8;
  const moving = (base + hourNum) % 6 || 6;
  const upper = TRIGRAMS.find((x) => x.num === upperNum)!;
  const lower = TRIGRAMS.find((x) => x.num === lowerNum)!;
  const lines = [...lower.lines, ...upper.lines];
  const values = lines.map((l, i) => (i + 1 === moving ? (l ? 9 : 6) : l ? 7 : 8)) as LineValue[];
  return divinationFromValues(values, 'time', question);
}
