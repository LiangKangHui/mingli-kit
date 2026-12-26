import { TAROT_DECK, type TarotCard } from './data/tarot';
import { createRng } from './random';
import type { RandomOptions } from './types';

export type { TarotCard };
export { TAROT_DECK };

export interface TarotSpread {
  name: string;
  positions: string[];
}

export const SPREADS = {
  single: { name: '单张指引', positions: ['今日指引'] },
  threeCard: { name: '时间之流', positions: ['过去', '现在', '未来'] },
  choice: { name: '二选一', positions: ['现状', '选择 A', '选择 B'] },
} satisfies Record<string, TarotSpread>;

export type SpreadKey = keyof typeof SPREADS;

export interface DrawnCard {
  position: string;
  card: TarotCard;
  reversed: boolean;
  keywords: string[];
}

export interface TarotReading {
  spread: string;
  question?: string;
  cards: DrawnCard[];
}

export interface DrawOptions extends RandomOptions {
  spread?: SpreadKey;
  question?: string;
  /** 只用 22 张大阿尔卡那 */
  majorOnly?: boolean;
}

/** 洗牌并按牌阵抽牌（Fisher–Yates），每张牌 50% 概率逆位 */
export function drawTarot(options: DrawOptions = {}): TarotReading {
  const spread = SPREADS[options.spread ?? 'single'];
  const rng = createRng(options.seed);
  const deck = (options.majorOnly ? TAROT_DECK.filter((c) => c.arcana === 'major') : TAROT_DECK).slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    spread: spread.name,
    ...(options.question ? { question: options.question } : {}),
    cards: spread.positions.map((position, i) => {
      const card = deck[i];
      const reversed = rng() < 0.5;
      return { position, card, reversed, keywords: reversed ? card.reversed : card.upright };
    }),
  };
}
