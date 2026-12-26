import { parseDateTime } from './time';

export interface ZodiacSign {
  name: string;
  en: string;
  symbol: string;
  element: '火' | '土' | '风' | '水';
  /** 起止日期（月-日），不同年份交界日可能相差一天 */
  range: [string, string];
  traits: string[];
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
  { name: '白羊座', en: 'Aries', symbol: '♈', element: '火', range: ['03-21', '04-19'], traits: ['热情', '果断', '冲劲'] },
  { name: '金牛座', en: 'Taurus', symbol: '♉', element: '土', range: ['04-20', '05-20'], traits: ['稳重', '务实', '享受'] },
  { name: '双子座', en: 'Gemini', symbol: '♊', element: '风', range: ['05-21', '06-21'], traits: ['机敏', '好奇', '善沟通'] },
  { name: '巨蟹座', en: 'Cancer', symbol: '♋', element: '水', range: ['06-22', '07-22'], traits: ['顾家', '细腻', '重感情'] },
  { name: '狮子座', en: 'Leo', symbol: '♌', element: '火', range: ['07-23', '08-22'], traits: ['自信', '大方', '有领导力'] },
  { name: '处女座', en: 'Virgo', symbol: '♍', element: '土', range: ['08-23', '09-22'], traits: ['严谨', '细致', '追求完美'] },
  { name: '天秤座', en: 'Libra', symbol: '♎', element: '风', range: ['09-23', '10-23'], traits: ['优雅', '公正', '重和谐'] },
  { name: '天蝎座', en: 'Scorpio', symbol: '♏', element: '水', range: ['10-24', '11-22'], traits: ['专注', '深刻', '有洞察力'] },
  { name: '射手座', en: 'Sagittarius', symbol: '♐', element: '火', range: ['11-23', '12-21'], traits: ['乐观', '自由', '爱探索'] },
  { name: '摩羯座', en: 'Capricorn', symbol: '♑', element: '土', range: ['12-22', '01-19'], traits: ['踏实', '自律', '有野心'] },
  { name: '水瓶座', en: 'Aquarius', symbol: '♒', element: '风', range: ['01-20', '02-18'], traits: ['独立', '创新', '理性'] },
  { name: '双鱼座', en: 'Pisces', symbol: '♓', element: '水', range: ['02-19', '03-20'], traits: ['浪漫', '敏感', '富同情心'] },
];

/** 太阳星座（按常用日期分界） */
export function zodiacSign(date: string): ZodiacSign {
  const { month, day } = parseDateTime(date);
  const md = month * 100 + day;
  const toNum = (s: string) => Number(s.replace('-', ''));
  for (const z of ZODIAC_SIGNS) {
    const [from, to] = z.range.map(toNum);
    const hit = from <= to ? md >= from && md <= to : md >= from || md <= to;
    if (hit) return z;
  }
  /* c8 ignore next */
  throw new Error(`无法判断星座：${date}`);
}
