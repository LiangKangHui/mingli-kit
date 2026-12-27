export const DISCLAIMER = '本内容基于传统文化与娱乐目的生成，仅供参考，请理性看待。';

export type PromptKind = 'natal' | 'daily' | 'divination' | 'tarot' | 'kline' | 'compat';

export interface PromptOptions {
  kind: PromptKind;
  /** 本库算出的结构化结果，原样交给模型 */
  data: unknown;
  /** 用户的问题（占卜类可选） */
  question?: string;
  /** 文风，默认「温和、积极、口语化」 */
  tone?: string;
  /** 输出字数上限，默认 300 */
  maxChars?: number;
}

export interface PromptMessages {
  system: string;
  user: string;
}

const TASK: Record<PromptKind, string> = {
  natal: '根据命盘数据，解读这个人的性格特点、优势与需要注意的地方。',
  daily: '根据今日运势数据，写一段今日运势，包含整体、事业、财运、感情、健康，以及一句行动建议。',
  divination: '根据卦象（本卦、动爻、变卦）解读问题的走向，给出建议。',
  kline: '根据人生 K 线数据，说明当前大运与流年所处的阶段，以及未来几年适合推进还是积累。',
  compat: '根据双人合盘数据，说明两个人的互补之处、相处雷区，并给出具体的相处建议。',
  tarot: '根据牌阵中每个位置的牌与正逆位解读问题，给出建议。',
};

/**
 * 生成交给大模型的提示词。排盘、起卦、抽牌都由本库确定性完成，
 * 模型只负责把结构化数据写成易读的文字，不允许自行编造盘面。
 */
export function buildPrompt(options: PromptOptions): PromptMessages {
  const tone = options.tone ?? '温和、积极、口语化';
  const maxChars = options.maxChars ?? 300;
  const system = [
    '你是一位熟悉中国传统命理与西方占星、塔罗的解读者。',
    '规则：',
    '1. 只依据下面提供的数据解读，不得自行推算或编造干支、星曜、卦象、牌面。',
    '2. 不做绝对化断言，不预言疾病、死亡、灾祸，不诱导消费或购买转运物品。',
    '3. 给出积极、可执行的建议。',
    `4. 文风：${tone}；全文不超过 ${maxChars} 字。`,
    `5. 结尾附上一句：「${DISCLAIMER}」`,
  ].join('\n');
  const user = [
    `任务：${TASK[options.kind]}`,
    options.question ? `问题：${options.question}` : '',
    '数据（JSON）：',
    JSON.stringify(options.data, null, 2),
  ]
    .filter(Boolean)
    .join('\n');
  return { system, user };
}
