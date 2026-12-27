import type { BaziChart } from './bazi';
import { dailyFortune } from './daily';
import { TEN_GODS } from './data/tengod';
import type { DrawnCard } from './tarot';
import type { BirthProfile } from './types';
import type { ZodiacSign } from './zodiac';

/** 倾向：进 = 主动推进，守 = 放慢沉淀，平 = 不明显 */
export type Lean = '进' | '守' | '平';

export interface ResonanceSignal {
  system: 'bazi' | 'zodiac' | 'tarot';
  /** 十神、星座或牌名（含正逆位） */
  label: string;
  /** -2（宜守）… 2（宜进） */
  drive: number;
  lean: Lean;
  keywords: string[];
}

export interface CrossResonance {
  date: string;
  /** 三个体系的信号，顺序为八字、星座、塔罗 */
  signals: [ResonanceSignal, ResonanceSignal, ResonanceSignal];
  /** 共振：至少两系同向且无反向；反差：同时有进有守；平和：信号不明显 */
  type: '共振' | '反差' | '平和';
  /** 共识方向，由三系合计得出 */
  direction: Lean;
  /** 反差时的标签，如 `东方劝冲 · 西方劝稳`；其余为 null */
  tension: string | null;
  conclusion: string;
}

const ELEMENT_DRIVE: Record<ZodiacSign['element'], number> = { 火: 2, 风: 1, 土: -1, 水: -1 };
/** 22 张大阿尔卡那正位的进取倾向，按牌序；逆位代表受阻，取反向 */
const MAJOR_DRIVE = [2, 2, -2, 0, 1, -1, 0, 2, 1, -2, 1, 0, -2, 1, -2, 1, 1, 1, -1, 2, 1, 0];
const SUIT_DRIVE = { 权杖: 2, 宝剑: 1, 圣杯: -1, 星币: -1 } as const;

const leanOf = (n: number): Lean => (n > 0 ? '进' : n < 0 ? '守' : '平');

export function tarotDrive(drawn: Pick<DrawnCard, 'card' | 'reversed'>): number {
  const base = drawn.card.suit ? SUIT_DRIVE[drawn.card.suit] : MAJOR_DRIVE[drawn.card.id];
  return base === 0 ? 0 : drawn.reversed ? -Math.sign(base) : base;
}

export interface ResonanceOptions {
  /** 当天抽到的牌；不传则用 `dailyFortune` 的每日塔罗 */
  tarot?: DrawnCard;
  chart?: BaziChart;
}

/** 东西方三系同频：把同一天的八字十神、太阳星座、塔罗放到同一条「进—守」轴上比较 */
export function crossResonance(profile: BirthProfile, date: string, options: ResonanceOptions = {}): CrossResonance {
  const day = dailyFortune(profile, date, { systems: ['bazi', 'zodiac', 'tarot'], chart: options.chart });
  const tarot = options.tarot ?? day.tarot!;
  const signal = (system: ResonanceSignal['system'], label: string, drive: number, keywords: string[]): ResonanceSignal =>
    ({ system, label, drive, lean: leanOf(drive), keywords });
  const tenGod = day.bazi!.tenGod;
  const signals: CrossResonance['signals'] = [
    signal('bazi', tenGod, TEN_GODS[tenGod].drive, TEN_GODS[tenGod].keywords),
    signal('zodiac', day.zodiac!.name, ELEMENT_DRIVE[day.zodiac!.element], day.zodiac!.traits),
    signal('tarot', `${tarot.card.name}${tarot.reversed ? '（逆位）' : ''}`, tarotDrive(tarot), tarot.keywords),
  ];

  const count = (l: Lean) => signals.filter((s) => s.lean === l).length;
  const [go, hold] = [count('进'), count('守')];
  const type = go && hold ? '反差' : go >= 2 || hold >= 2 ? '共振' : '平和';
  const direction = leanOf(signals.reduce((s, x) => s + x.drive, 0));

  const [east, sign, card] = signals;
  const west = sign.lean === card.lean || card.lean === '平' ? sign.lean : sign.lean === '平' ? card.lean : null;
  const word = { 进: '冲', 守: '稳', 平: '缓' };
  let tension: string | null = null;
  if (type === '反差') {
    tension = west && west !== '平' && east.lean !== '平' && west !== east.lean
      ? `东方劝${word[east.lean]} · 西方劝${word[west]}`
      : `性子想${word[sign.lean]} · 牌面劝${word[card.lean]}`;
  }
  const act = { 进: '主动推进一步', 守: '放慢半拍', 平: '按平常节奏走' }[direction];
  const conclusion =
    type === '共振' ? `${go > hold ? go : hold} 个体系指向同一边：今天宜${act}。`
      : type === '反差' ? `三系意见不一，合起来看宜${act}，先定底线再行动。`
        : `三系信号都不强，今天${act}就好。`;
  return { date: day.date, signals, type, direction, tension, conclusion };
}
