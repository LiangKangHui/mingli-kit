export interface TarotCard {
  id: number;
  name: string;
  en: string;
  arcana: 'major' | 'minor';
  suit?: '权杖' | '圣杯' | '宝剑' | '星币';
  upright: string[];
  reversed: string[];
}

const MAJOR: Array<[string, string, string[], string[]]> = [
  ['愚者', 'The Fool', ['新的开始', '自由', '冒险'], ['鲁莽', '犹豫', '方向不明']],
  ['魔术师', 'The Magician', ['创造力', '行动', '资源整合'], ['空想', '技巧不足', '欺瞒']],
  ['女祭司', 'The High Priestess', ['直觉', '潜意识', '静观'], ['忽视内心', '秘密', '表面化']],
  ['皇后', 'The Empress', ['丰盛', '滋养', '美感'], ['依赖', '停滞', '过度付出']],
  ['皇帝', 'The Emperor', ['权威', '秩序', '掌控'], ['专断', '僵化', '失控']],
  ['教皇', 'The Hierophant', ['传统', '指引', '信念'], ['教条', '叛逆', '盲从']],
  ['恋人', 'The Lovers', ['爱与选择', '和谐', '价值一致'], ['失衡', '犹豫不决', '关系考验']],
  ['战车', 'The Chariot', ['意志', '胜利', '前进'], ['失去方向', '急躁', '受阻']],
  ['力量', 'Strength', ['勇气', '耐心', '柔中带刚'], ['自我怀疑', '软弱', '情绪失控']],
  ['隐者', 'The Hermit', ['内省', '独处', '寻找答案'], ['孤立', '逃避', '迷失']],
  ['命运之轮', 'Wheel of Fortune', ['转机', '周期', '好运'], ['波折', '抗拒变化', '时机未到']],
  ['正义', 'Justice', ['公平', '因果', '理性判断'], ['偏颇', '逃避责任', '不公']],
  ['倒吊人', 'The Hanged Man', ['换个角度', '等待', '放下'], ['拖延', '无谓牺牲', '固执']],
  ['死神', 'Death', ['结束与新生', '转变', '告别'], ['抗拒改变', '停滞', '拖泥带水']],
  ['节制', 'Temperance', ['平衡', '调和', '耐心'], ['失衡', '过度', '急于求成']],
  ['恶魔', 'The Devil', ['欲望', '束缚', '诱惑'], ['挣脱', '觉醒', '重获自由']],
  ['高塔', 'The Tower', ['突变', '打破旧局', '觉醒'], ['延迟的变化', '侥幸', '内在动荡']],
  ['星星', 'The Star', ['希望', '疗愈', '灵感'], ['失望', '信心不足', '迷茫']],
  ['月亮', 'The Moon', ['不安', '幻象', '潜意识'], ['真相浮现', '释怀', '走出迷雾']],
  ['太阳', 'The Sun', ['成功', '活力', '喜悦'], ['短暂低落', '过度乐观', '延迟']],
  ['审判', 'Judgement', ['觉醒', '复苏', '重要决定'], ['自责', '错失机会', '犹豫']],
  ['世界', 'The World', ['圆满', '完成', '整合'], ['未竟', '缺少收尾', '停滞']],
];

const SUITS: Array<{ suit: NonNullable<TarotCard['suit']>; en: string; theme: string }> = [
  { suit: '权杖', en: 'Wands', theme: '行动与事业' },
  { suit: '圣杯', en: 'Cups', theme: '情感与关系' },
  { suit: '宝剑', en: 'Swords', theme: '思维与冲突' },
  { suit: '星币', en: 'Pentacles', theme: '金钱与现实' },
];

const RANKS: Array<[string, string, string, string]> = [
  ['王牌', 'Ace', '新的契机', '契机延误'],
  ['二', 'Two', '抉择与平衡', '犹豫失衡'],
  ['三', 'Three', '合作与成长', '协作受阻'],
  ['四', 'Four', '稳定与休整', '停滞保守'],
  ['五', 'Five', '挑战与失落', '走出困境'],
  ['六', 'Six', '过渡与回报', '回报迟来'],
  ['七', 'Seven', '坚持与考验', '动摇退缩'],
  ['八', 'Eight', '进展与投入', '方向偏离'],
  ['九', 'Nine', '接近成果', '焦虑透支'],
  ['十', 'Ten', '阶段完结', '负担过重'],
  ['侍从', 'Page', '学习与消息', '不成熟'],
  ['骑士', 'Knight', '推进与行动', '冒进或停滞'],
  ['王后', 'Queen', '成熟与包容', '情绪化'],
  ['国王', 'King', '掌控与权威', '专横失衡'],
];

export const TAROT_DECK: TarotCard[] = [
  ...MAJOR.map(([name, en, upright, reversed], id) => ({
    id, name, en, arcana: 'major' as const, upright, reversed,
  })),
  ...SUITS.flatMap(({ suit, en: suitEn, theme }, s) =>
    RANKS.map(([rank, rankEn, up, down], r) => ({
      id: 22 + s * 14 + r,
      name: `${suit}${rank}`,
      en: `${rankEn} of ${suitEn}`,
      arcana: 'minor' as const,
      suit,
      upright: [up, theme],
      reversed: [down, theme],
    })),
  ),
];
