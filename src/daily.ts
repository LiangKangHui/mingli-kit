import LunarJS from 'lunar-javascript';
import { baziChart, type BaziChart } from './bazi';
import { drawTarot, type DrawnCard } from './tarot';
import { parseDateTime } from './time';
import type { BirthProfile } from './types';
import { castByCoins, type Divination } from './yijing';
import { TEN_GODS } from './data/tengod';
import { dayMasterStrength, scoreTransit, type DayMasterStrength, type ScorePart } from './score';
import {
  WUXING_COLORS, WUXING_NUMBERS, relationTo, wuxingOf, type Relation, type TenGod, type ZhiRelation,
} from './wuxing';
import { zodiacSign, type ZodiacSign } from './zodiac';

const { Solar } = LunarJS;

export type DailySystem = 'bazi' | 'zodiac' | 'tarot' | 'yijing';

export interface FortuneScores {
  overall: number;
  career: number;
  wealth: number;
  love: number;
  health: number;
}

export interface DailyFortune {
  date: string;
  /** 当日干支（年 月 日） */
  dayGanZhi: string;
  lunarDate: string;
  /** 黄历宜忌 */
  yi: string[];
  ji: string[];
  bazi?: {
    /** 当日天干对日主的十神 */
    tenGod: TenGod;
    relation: Relation;
    scores: FortuneScores;
    /** 整体分的逐项来源：60 + 各项 delta 之和（再限制到 5–98） */
    reasons: ScorePart[];
    keywords: string[];
    advice: string;
    warnings: string[];
    /** 幸运色、数取第一喜用神对应的五行 */
    luckyColors: string[];
    luckyNumbers: number[];
  };
  zodiac?: ZodiacSign;
  tarot?: DrawnCard;
  yijing?: Divination;
}

/** 十神在各维度上相对整体分的偏移。十组互不相同，相邻两天十神必不同，五维分数因此不会重复 */
const DIMENSION: Record<TenGod, Omit<FortuneScores, 'overall'>> = {
  比肩: { career: 1, wealth: -5, love: -1, health: 6 },
  劫财: { career: 0, wealth: -9, love: -4, health: 4 },
  食神: { career: 2, wealth: 4, love: 5, health: 3 },
  伤官: { career: 5, wealth: 2, love: -5, health: -3 },
  偏财: { career: 3, wealth: 9, love: 2, health: -4 },
  正财: { career: 1, wealth: 8, love: 4, health: -1 },
  七杀: { career: 8, wealth: -2, love: -4, health: -7 },
  正官: { career: 9, wealth: 1, love: 3, health: -3 },
  偏印: { career: 2, wealth: -6, love: -4, health: 3 },
  正印: { career: 4, wealth: -4, love: 1, health: 7 },
};

const DAY_BRANCH_WARNING: Partial<Record<ZhiRelation, string>> = {
  六冲: '相冲，出行和重要决定多留余地',
  相刑: '相刑，小事别较真',
  六害: '相害，重要的话当面讲清楚',
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

function baziDaily(
  chart: BaziChart, strength: DayMasterStrength, dayGanZhi: string, monthZhi: string,
): NonNullable<DailyFortune['bazi']> {
  const [dayGan, dayZhi] = [...dayGanZhi];
  const relation = relationTo(chart.dayMasterWuXing, wuxingOf(dayGan));
  const { score, tenGod, dayBranch, parts } = scoreTransit(chart, strength, dayGanZhi, { monthZhi });
  const profile = TEN_GODS[tenGod];
  const keywords = [...profile.keywords];
  // 日支为感情宫位，合冲对感情影响更明显
  const loveShift = (dayBranch.includes('六合') ? 5 : 0) - (dayBranch.includes('六冲') ? 5 : 0);
  if (dayBranch.includes('六冲')) keywords.push('变动');
  if (dayBranch.includes('六合') || dayBranch.includes('三合')) keywords.push('和合');

  const offset = DIMENSION[tenGod];
  const lucky = strength.favorable[0];
  const warnings = dayBranch.flatMap((r) => DAY_BRANCH_WARNING[r] ?? []);
  return {
    tenGod,
    relation,
    scores: {
      overall: score,
      career: clamp(score + offset.career),
      wealth: clamp(score + offset.wealth),
      love: clamp(score + offset.love + loveShift),
      health: clamp(score + offset.health),
    },
    reasons: parts,
    keywords,
    advice: profile.advice,
    warnings: warnings.length
      ? [`今日${dayZhi}与日支${chart.pillars.day.zhi}${warnings.join('；')}。`]
      : [],
    luckyColors: WUXING_COLORS[lucky],
    luckyNumbers: WUXING_NUMBERS[lucky],
  };
}

export interface DailyOptions {
  /** 要包含的体系，默认全部 */
  systems?: DailySystem[];
  /** 已算好的八字盘，可省去重复排盘 */
  chart?: BaziChart;
}

/**
 * 每日运势。同一个人同一天，塔罗和卦象结果固定（以出生信息 + 日期为种子），
 * 反复打开不会变。
 */
export function dailyFortune(profile: BirthProfile, date: string, options: DailyOptions = {}): DailyFortune {
  const systems = new Set(options.systems ?? ['bazi', 'zodiac', 'tarot', 'yijing']);
  const t = parseDateTime(date);
  const lunar = Solar.fromYmd(t.year, t.month, t.day).getLunar();
  const dateStr = `${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`;
  const seed = `${profile.birth}|${profile.gender}|${dateStr}`;

  const result: DailyFortune = {
    date: dateStr,
    dayGanZhi: `${lunar.getYearInGanZhiByLiChun()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日`,
    lunarDate: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    yi: lunar.getDayYi(),
    ji: lunar.getDayJi(),
  };

  if (systems.has('bazi')) {
    const chart = options.chart ?? baziChart(profile);
    result.bazi = baziDaily(chart, dayMasterStrength(chart), lunar.getDayInGanZhi(), lunar.getMonthZhi());
  }
  if (systems.has('zodiac')) result.zodiac = zodiacSign(profile.birth);
  if (systems.has('tarot')) result.tarot = drawTarot({ seed: `${seed}|tarot`, majorOnly: true }).cards[0];
  if (systems.has('yijing')) result.yijing = castByCoins({ seed: `${seed}|yijing` });
  return result;
}
