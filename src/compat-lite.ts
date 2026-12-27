/**
 * 轻量默契（只用月日）。此文件不依赖八字与历法模块，措辞只谈性格与相处，
 * 供小程序裁剪包单独引入：`import { compatibilityLite } from 'mingli-kit/lite'`。
 */
import { SOLAR_TERMS, type SolarTerm } from './data/solar-terms';
import { ZODIAC_SIGNS, zodiacSign, type ZodiacSign } from './zodiac';

export { SOLAR_TERMS, ZODIAC_SIGNS, zodiacSign, type SolarTerm, type ZodiacSign };

export interface ZodiacChemistry {
  score: number;
  /** 两个星座元素碰在一起的反应名 */
  reaction: string;
  spark: string;
  /** 相处雷区 */
  pitfall: string;
  tip: string;
}

type Element = ZodiacSign['element'];
const CHEMISTRY: Record<string, Omit<ZodiacChemistry, 'score'>> = {
  火火: { reaction: '双倍热度', spark: '一拍即合，说走就走', pitfall: '两个人都不肯先停下来听', tip: '约好吵架时谁先喊暂停' },
  火土: { reaction: '热浪遇山', spark: '一个点火，一个兜底', pitfall: '一个嫌慢，一个嫌急', tip: '大事按稳的来，小事按快的来' },
  火风: { reaction: '风助火势', spark: '点子和行动力互相加速', pitfall: '开头太多，收尾太少', tip: '每次只挑一件事做完' },
  火水: { reaction: '蒸汽反应', spark: '情绪浓度高，彼此吸引', pitfall: '直话伤人，沉默也伤人', tip: '先说感受，再说道理' },
  土土: { reaction: '双重地基', spark: '踏实可靠，说到做到', pitfall: '都等对方先开口', tip: '每月安排一次没做过的事' },
  土风: { reaction: '山间来风', spark: '一个落地，一个开窗', pitfall: '计划总被临时起意打乱', tip: '留出一天不做计划' },
  土水: { reaction: '水润土厚', spark: '一个给安全感，一个给温度', pitfall: '付出不说，委屈攒着', tip: '需要什么直接讲出来' },
  风风: { reaction: '话题不断', spark: '聊天永远不冷场', pitfall: '说得热闹，落地太少', tip: '聊完顺手定下时间地点' },
  风水: { reaction: '风起涟漪', spark: '一个讲道理，一个懂情绪', pitfall: '认真倾诉时被当成辩题', tip: '先问对方想要办法还是想要陪伴' },
  水水: { reaction: '深海共鸣', spark: '不用开口就懂', pitfall: '情绪互相传染，一起下沉', tip: '低落时一起出门走走' },
};
const ORDER: Element[] = ['火', '土', '风', '水'];
/** 按两星座在黄道上的间隔（0–6 宫）打分：四宫同元素最顺，三宫相刑最磨 */
const BY_DISTANCE = [78, 64, 82, 54, 92, 62, 75];

export function zodiacChemistry(a: ZodiacSign, b: ZodiacSign): ZodiacChemistry {
  const index = (z: ZodiacSign) => ZODIAC_SIGNS.findIndex((x) => x.name === z.name);
  const gap = Math.abs(index(a) - index(b));
  const pair = [a.element, b.element].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join('');
  return { score: BY_DISTANCE[Math.min(gap, 12 - gap)], ...CHEMISTRY[pair] };
}

/** 由月日取出生节气（按常见日期，交界日可能相差一两天） */
export function birthSolarTerm(monthDay: string): SolarTerm {
  const md = normalize(monthDay);
  return [...SOLAR_TERMS].reverse().find((s) => s.start <= md) ?? SOLAR_TERMS[SOLAR_TERMS.length - 1];
}

function normalize(monthDay: string): string {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(monthDay.trim());
  if (!m) throw new Error(`月日格式应为 MM-DD，收到：${monthDay}`);
  return `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

export interface LitePerson {
  zodiac: ZodiacSign;
  solarTerm: SolarTerm;
}

export interface LiteCompatibility {
  mode: 'lite';
  score: number;
  label: string;
  people: [LitePerson, LitePerson];
  zodiac: ZodiacChemistry;
  /** 两个出生节气的季节关系 */
  season: { score: number; text: string };
  /** 互动关键词 */
  keywords: string[];
}

const SEASONS = ['春', '夏', '秋', '冬'];

/** 双人性格默契：太阳星座 × 出生节气，只需要双方生日的月和日（`MM-DD`） */
export function compatibilityLite(a: string, b: string): LiteCompatibility {
  // 用闰年校验，允许 02-29
  const person = (md: string): LitePerson => ({ zodiac: zodiacSign(`2000-${normalize(md)}`), solarTerm: birthSolarTerm(md) });
  const people: [LitePerson, LitePerson] = [person(a), person(b)];
  const [x, y] = people;
  const zodiac = zodiacChemistry(x.zodiac, y.zodiac);
  const gap = Math.abs(SEASONS.indexOf(x.solarTerm.season) - SEASONS.indexOf(y.solarTerm.season));
  const season = gap === 0
    ? { score: 85, text: `同在${x.solarTerm.season}天出生，节奏相近` }
    : gap === 2
      ? { score: 72, text: '季节相对，看到的是彼此没有的那一面' }
      : { score: 78, text: '季节相邻，一个接着一个，容易接上话' };
  const score = Math.round(zodiac.score * 0.6 + season.score * 0.4);
  return {
    mode: 'lite',
    score,
    label: score >= 84 ? '默契搭档' : score >= 76 ? '合拍玩伴' : score >= 68 ? '互补搭子' : '反差组合',
    people,
    zodiac,
    season,
    keywords: [...new Set([zodiac.reaction, x.solarTerm.trait, y.solarTerm.trait])],
  };
}
