import { describe, expect, it } from 'vitest';
import {
  HEXAGRAMS, TAROT_DECK, baziChart, buildPrompt, castByCoins, castByTime, createRng, dailyFortune,
  divinationFromValues, drawTarot, hexagramFromTrigrams, hourToTimeIndex, parseDateTime, relationTo,
  toTrueSolarTime, ziweiChart, zodiacSign, DISCLAIMER,
} from '../src/index';

const me = { birth: '1990-05-17 08:30', gender: 'male' as const };

describe('时间', () => {
  it('校验日期格式', () => {
    expect(parseDateTime('2000-1-1 9:05')).toEqual({ year: 2000, month: 1, day: 1, hour: 9, minute: 5 });
    expect(() => parseDateTime('2023-02-30 10:00')).toThrow();
    expect(() => parseDateTime('昨天')).toThrow();
  });

  it('真太阳时：乌鲁木齐比北京时间晚约两小时', () => {
    const t = toTrueSolarTime(parseDateTime('1990-05-17 08:30'), 87.6);
    expect(t.hour).toBe(6);
    expect(t.minute).toBeGreaterThanOrEqual(20);
    expect(t.minute).toBeLessThanOrEqual(30);
  });

  it('真太阳时可跨日', () => {
    const t = toTrueSolarTime(parseDateTime('2000-01-01 00:30'), 100);
    expect([t.year, t.month, t.day]).toEqual([1999, 12, 31]);
  });
});

describe('八字', () => {
  it('2000-01-01 12:00 为 己卯 丙子 戊午 戊午', () => {
    const c = baziChart({ birth: '2000-01-01 12:00', gender: 'female' });
    const p = c.pillars;
    expect([p.year.ganZhi, p.month.ganZhi, p.day.ganZhi, p.hour?.ganZhi]).toEqual(['己卯', '丙子', '戊午', '戊午']);
    expect(c.dayMaster).toBe('戊');
    expect(c.dayMasterWuXing).toBe('土');
  });

  it('四柱、十神、五行统计、大运', () => {
    const c = baziChart(me);
    expect(c.pillars.day.ganZhi).toBe('壬午');
    expect(c.pillars.day.shiShen).toBe('日主');
    expect(c.pillars.hour?.shiShen).toBe('食神');
    expect(Object.values(c.wuxingCount).reduce((a, b) => a + b, 0)).toBe(8);
    expect(c.daYun.length).toBeGreaterThan(0);
    expect(c.daYun[0].ganZhi).toHaveLength(2);
  });

  it('提供经度时用真太阳时', () => {
    const c = baziChart({ ...me, longitude: 87.6 });
    expect(c.solarTime.startsWith('1990-05-17 06:')).toBe(true);
    expect(c.pillars.hour?.zhi).toBe('卯');
  });
});

describe('五行', () => {
  it('生克关系', () => {
    expect(relationTo('水', '木')).toBe('我生');
    expect(relationTo('水', '火')).toBe('我克');
    expect(relationTo('水', '土')).toBe('克我');
    expect(relationTo('水', '金')).toBe('生我');
    expect(relationTo('水', '水')).toBe('同我');
  });
});

describe('紫微斗数', () => {
  it('时辰换算', () => {
    expect(hourToTimeIndex(0)).toBe(0);
    expect(hourToTimeIndex(1)).toBe(1);
    expect(hourToTimeIndex(8)).toBe(4);
    expect(hourToTimeIndex(22)).toBe(11);
    expect(hourToTimeIndex(23)).toBe(12);
  });

  it('排出十二宫', () => {
    const z = ziweiChart(me);
    if (!z.available) throw new Error('应能排盘');
    expect(z.palaces).toHaveLength(12);
    expect(z.soul).toBe('巨门');
    expect(z.fiveElementsClass).toBe('火六局');
    expect(z.palaces.filter((p) => p.isBodyPalace)).toHaveLength(1);
  });
});

describe('星座', () => {
  it.each([
    ['1990-03-20', '双鱼座'], ['1990-03-21', '白羊座'], ['1990-12-31', '摩羯座'],
    ['1990-01-19', '摩羯座'], ['1990-01-20', '水瓶座'], ['1990-05-17', '金牛座'],
  ])('%s → %s', (d, name) => expect(zodiacSign(d).name).toBe(name));
});

describe('周易', () => {
  it('六十四卦齐全且不重复', () => {
    expect(HEXAGRAMS).toHaveLength(64);
    expect(new Set(HEXAGRAMS.map((h) => h.lines.join(''))).size).toBe(64);
  });

  it('卦名与卦象', () => {
    expect(HEXAGRAMS[2].fullName).toBe('水雷屯');
    expect(HEXAGRAMS[0].fullName).toBe('乾为天');
    expect(hexagramFromTrigrams('坤', '乾').name).toBe('泰');
    expect(hexagramFromTrigrams('离', '坎').number).toBe(64);
  });

  it('动爻生成变卦：乾初爻动变姤', () => {
    const d = divinationFromValues([9, 7, 7, 7, 7, 7]);
    expect(d.original.name).toBe('乾');
    expect(d.movingLines).toEqual([1]);
    expect(d.changed?.fullName).toBe('天风姤');
  });

  it('无动爻时没有变卦', () => {
    expect(divinationFromValues([7, 8, 7, 8, 7, 8]).changed).toBeNull();
  });

  it('金钱卦：同种子结果相同', () => {
    const a = castByCoins({ seed: 'x' });
    expect(castByCoins({ seed: 'x' })).toEqual(a);
    expect(a.values.every((v) => [6, 7, 8, 9].includes(v))).toBe(true);
  });

  it('时间起卦：恰好一个动爻', () => {
    const d = castByTime('2026-12-26 15:30');
    expect(d.movingLines).toHaveLength(1);
    expect(d.changed).not.toBeNull();
  });
});

describe('塔罗', () => {
  it('78 张牌', () => {
    expect(TAROT_DECK).toHaveLength(78);
    expect(new Set(TAROT_DECK.map((c) => c.id)).size).toBe(78);
  });

  it('牌阵内不重复，同种子可复现', () => {
    const r = drawTarot({ spread: 'threeCard', seed: 7 });
    expect(r.cards.map((c) => c.position)).toEqual(['过去', '现在', '未来']);
    expect(new Set(r.cards.map((c) => c.card.id)).size).toBe(3);
    expect(drawTarot({ spread: 'threeCard', seed: 7 })).toEqual(r);
  });

  it('随机数分布大致均匀', () => {
    const rng = createRng('dist');
    const n = 10000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += rng();
    expect(sum / n).toBeGreaterThan(0.48);
    expect(sum / n).toBeLessThan(0.52);
  });
});

describe('每日运势', () => {
  it('壬水日主遇甲日为食神', () => {
    const d = dailyFortune(me, '2026-12-26');
    expect(d.dayGanZhi.endsWith('甲戌日')).toBe(true);
    expect(d.bazi?.relation).toBe('我生');
    expect(d.bazi?.tenGod).toBe('食神');
    expect(d.yi.length).toBeGreaterThan(0);
    expect(d.zodiac?.name).toBe('金牛座');
  });

  it('同一人同一天结果固定', () => {
    expect(dailyFortune(me, '2026-12-26')).toEqual(dailyFortune(me, '2026-12-26'));
  });

  it('日支相冲时扣分并提醒', () => {
    // 壬午日主，子日冲午
    const d = dailyFortune(me, '2026-12-28', { systems: ['bazi'] });
    expect(d.dayGanZhi.endsWith('丙子日')).toBe(true);
    expect(d.bazi?.warnings).toHaveLength(1);
    expect(d.tarot).toBeUndefined();
  });
});

describe('提示词', () => {
  it('包含规则、数据和免责声明', () => {
    const p = buildPrompt({ kind: 'daily', data: { a: 1 } });
    expect(p.system).toContain(DISCLAIMER);
    expect(p.system).toContain('不得自行推算');
    expect(p.user).toContain('"a": 1');
  });
});
