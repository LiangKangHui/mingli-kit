import LunarJS from 'lunar-javascript';
import { baziChart, type BaziChart } from './bazi';
import { drawTarot, type DrawnCard } from './tarot';
import { parseDateTime } from './time';
import type { BirthProfile, WuXing } from './types';
import { castByCoins, type Divination } from './yijing';
import {
  GAN, WUXING_COLORS, WUXING_NUMBERS, WUXING, isChong, isHe, relationTo, wuxingOf, type Relation,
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
    tenGod: string;
    relation: Relation;
    scores: FortuneScores;
    keywords: string[];
    advice: string;
    warnings: string[];
    luckyColors: string[];
    luckyNumbers: number[];
  };
  zodiac?: ZodiacSign;
  tarot?: DrawnCard;
  yijing?: Divination;
}

const TEN_GOD: Record<Relation, [string, string]> = {
  // [阴阳相同, 阴阳不同]
  同我: ['比肩', '劫财'],
  我生: ['食神', '伤官'],
  我克: ['偏财', '正财'],
  克我: ['七杀', '正官'],
  生我: ['偏印', '正印'],
};

/** 简化模型：只看当日天干与日主的生克关系，不判断喜用神 */
const BASE: Record<Relation, { scores: FortuneScores; keywords: string[]; advice: string }> = {
  同我: {
    scores: { overall: 70, career: 65, wealth: 55, love: 65, health: 75 },
    keywords: ['人际活跃', '合作', '竞争'],
    advice: '适合团队协作、拓展人脉；注意避免与人争执和冲动消费。',
  },
  我生: {
    scores: { overall: 72, career: 68, wealth: 66, love: 74, health: 70 },
    keywords: ['表达', '创意', '展现才华'],
    advice: '适合表达想法、做创意类工作；说话注意分寸。',
  },
  我克: {
    scores: { overall: 75, career: 70, wealth: 82, love: 68, health: 68 },
    keywords: ['财运', '务实', '收获'],
    advice: '适合处理钱财和具体事务，量力而行，别贪多。',
  },
  克我: {
    scores: { overall: 65, career: 78, wealth: 62, love: 60, health: 62 },
    keywords: ['压力', '责任', '规则'],
    advice: '工作上有压力也有机会，按规矩办事，注意劳逸结合。',
  },
  生我: {
    scores: { overall: 78, career: 70, wealth: 60, love: 70, health: 80 },
    keywords: ['贵人', '学习', '安稳'],
    advice: '适合学习充电，向前辈请教，容易得到帮助。',
  },
};

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const isYang = (gan: string) => GAN.indexOf(gan as (typeof GAN)[number]) % 2 === 0;

function baziDaily(chart: BaziChart, dayGan: string, dayZhi: string): NonNullable<DailyFortune['bazi']> {
  const relation = relationTo(chart.dayMasterWuXing, wuxingOf(dayGan));
  const tenGod = TEN_GOD[relation][isYang(dayGan) === isYang(chart.dayMaster) ? 0 : 1];
  const base = BASE[relation];
  const scores = { ...base.scores };
  const keywords = [...base.keywords];
  const warnings: string[] = [];
  const natalZhi = chart.pillars.day.zhi;

  if (isChong(dayZhi, natalZhi)) {
    for (const k of Object.keys(scores) as (keyof FortuneScores)[]) scores[k] -= 8;
    keywords.push('变动');
    warnings.push(`今日${dayZhi}与日支${natalZhi}相冲，出行和重要决定多留余地。`);
  } else if (isHe(dayZhi, natalZhi)) {
    scores.overall += 5;
    scores.love += 6;
    keywords.push('和合');
  }
  for (const k of Object.keys(scores) as (keyof FortuneScores)[]) scores[k] = clamp(scores[k]);

  // 幸运色、数取「生我」的五行（印星），寓意得助
  const support = WUXING[(WUXING.indexOf(chart.dayMasterWuXing) + 4) % 5] as WuXing;
  return {
    tenGod,
    relation,
    scores,
    keywords,
    advice: base.advice,
    warnings,
    luckyColors: WUXING_COLORS[support],
    luckyNumbers: WUXING_NUMBERS[support],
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
    dayGanZhi: `${lunar.getYearInGanZhiExact()}年 ${lunar.getMonthInGanZhiExact()}月 ${lunar.getDayInGanZhi()}日`,
    lunarDate: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    yi: lunar.getDayYi(),
    ji: lunar.getDayJi(),
  };

  if (systems.has('bazi')) {
    const chart = options.chart ?? baziChart(profile);
    result.bazi = baziDaily(chart, lunar.getDayGan(), lunar.getDayZhi());
  }
  if (systems.has('zodiac')) result.zodiac = zodiacSign(profile.birth);
  if (systems.has('tarot')) result.tarot = drawTarot({ seed: `${seed}|tarot`, majorOnly: true }).cards[0];
  if (systems.has('yijing')) result.yijing = castByCoins({ seed: `${seed}|yijing` });
  return result;
}
