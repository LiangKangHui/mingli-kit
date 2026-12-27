import type { BirthProfile } from './types';

export interface ParsedTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const RE = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?$/;

export function parseDateTime(text: string): ParsedTime {
  const m = RE.exec(text.trim());
  if (!m) throw new Error(`时间格式应为 YYYY-MM-DD HH:mm，收到：${text}`);
  const [year, month, day, hour, minute] = [m[1], m[2], m[3], m[4] ?? '12', m[5] ?? '0'].map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day || hour > 23 || minute > 59) {
    throw new Error(`无效的日期时间：${text}`);
  }
  return { year, month, day, hour, minute };
}

/**
 * 均时差（分钟）：真太阳时与平太阳时之差，近似公式误差约 ±1 分钟。
 */
export function equationOfTime(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const n = Math.floor((Date.UTC(year, month - 1, day) - start) / 86400000) + 1;
  const b = (2 * Math.PI * (n - 81)) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

/**
 * 把北京时间换算成出生地的真太阳时。
 * 经度差每 1° 相差 4 分钟（以东经 120° 为基准），再加均时差。
 */
export function toTrueSolarTime(t: ParsedTime, longitude: number): ParsedTime {
  if (longitude < -180 || longitude > 180) throw new Error(`经度超出范围：${longitude}`);
  const offset = (longitude - 120) * 4 + equationOfTime(t.year, t.month, t.day);
  const d = new Date(Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) + Math.round(offset) * 60000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

/** 时辰是否未知：显式声明，或 `birth` 只写了日期 */
export const isHourUnknown = (profile: Pick<BirthProfile, 'birth' | 'hourUnknown'>): boolean =>
  profile.hourUnknown === true || !profile.birth.includes(':');

/** 排盘实际使用的出生时刻：有经度就用真太阳时；时辰未知时取当天正午，仅供定年、月、日柱 */
export function resolveBirthTime(profile: BirthProfile): ParsedTime {
  const t = parseDateTime(profile.birth);
  if (isHourUnknown(profile)) return { ...t, hour: 12, minute: 0 };
  return profile.longitude === undefined ? t : toTrueSolarTime(t, profile.longitude);
}

export const pad = (n: number) => String(n).padStart(2, '0');
export const formatDate = (t: Pick<ParsedTime, 'year' | 'month' | 'day'>) => `${t.year}-${pad(t.month)}-${pad(t.day)}`;
export const formatTime = (t: ParsedTime) =>
  `${t.year}-${pad(t.month)}-${pad(t.day)} ${pad(t.hour)}:${pad(t.minute)}`;
