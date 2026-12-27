import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  GLOSSARY, STARS, TAROT_DECK, TEN_GODS, almanac, baziChart, birthSolarTerm, compatibility, compatibilityLite,
  createRng, crossResonance, dailyFortune, dayMasterStrength, drawTarot, hiddenGanWeights, lifeKline, seasonState,
  tenGodOf, tideCurve, yearGanZhi, zhiRelations, ziweiChart, ZHI, type BirthProfile,
} from '../src/index';

const me: BirthProfile = { birth: '1996-08-15 09:30', gender: 'female', longitude: 113.26 };
const ta: BirthProfile = { birth: '1994-03-02', gender: 'male' };

/** 固定种子生成一批不同的人，用来验证普遍成立的性质 */
const people: BirthProfile[] = (() => {
  const rng = createRng('people');
  const n = (lo: number, hi: number) => String(lo + Math.floor(rng() * (hi - lo + 1))).padStart(2, '0');
  return Array.from({ length: 60 }, (_, i) => ({
    birth: `${n(1955, 2012)}-${n(1, 12)}-${n(1, 28)} ${n(0, 23)}:${n(0, 59)}`,
    gender: i % 2 ? 'male' : 'female',
  }));
})();

describe('时辰未知', () => {
  it.each([
    ['只写日期', { ...me, birth: '1996-08-15' }],
    ['显式声明', { ...me, hourUnknown: true }],
  ])('%s：只排三柱，不给出错误时柱', (_, p) => {
    const c = baziChart(p);
    expect(c.pillars.hour).toBeNull();
    expect(c.hourUnknown).toBe(true);
    expect(c.solarTime).toBe('1996-08-15');
    expect(c.lunarDate).not.toContain('时');
    expect(Object.values(c.wuxingCount).reduce((a, b) => a + b, 0)).toBe(6);
    expect(c.pillars.day.ganZhi).toBe(baziChart(me).pillars.day.ganZhi);
  });

  it('当天交节时标出可能差一位的柱', () => {
    // 2000-02-04 20:40 立春，当天之内年柱、月柱都会变
    expect(baziChart({ birth: '2000-02-04', gender: 'male' }).uncertainPillars).toEqual(['year', 'month']);
    expect(baziChart({ birth: '2000-02-10', gender: 'male' }).uncertainPillars).toEqual([]);
    expect(baziChart({ birth: '2000-02-04 10:00', gender: 'male' }).uncertainPillars).toEqual([]);
  });

  it('紫微返回补时辰提示', () => {
    const z = ziweiChart({ ...me, hourUnknown: true });
    expect(z.available).toBe(false);
    if (!z.available) expect(z.message).toContain('时辰');
  });

  it('其余接口照常可用', () => {
    expect(tideCurve(ta, '2026-12-28').days).toHaveLength(15);
    expect(lifeKline(ta).approximate).toBe(true);
    expect(lifeKline(me).approximate).toBe(false);
  });
});

describe('干支关系', () => {
  it('合冲刑害', () => {
    expect(zhiRelations('子', '午')).toEqual(['六冲']);
    expect(zhiRelations('巳', '申')).toEqual(['六合', '相刑']);
    expect(zhiRelations('寅', '巳')).toEqual(['相刑', '六害']);
    expect(zhiRelations('申', '子')).toEqual(['三合']);
    expect(zhiRelations('午', '午')).toEqual(['相刑']);
    expect(zhiRelations('子', '子')).toEqual([]);
  });

  it('关系是对称的', () => {
    for (const a of ZHI) for (const b of ZHI) expect(zhiRelations(a, b)).toEqual(zhiRelations(b, a));
  });

  it('十神、流年干支、藏干权重、月令旺衰', () => {
    expect(tenGodOf('甲', '丙')).toBe('食神');
    expect(tenGodOf('甲', '辛')).toBe('正官');
    expect([yearGanZhi(1984), yearGanZhi(2026), yearGanZhi(2027)]).toEqual(['甲子', '丙午', '丁未']);
    for (const z of ZHI) expect(hiddenGanWeights(z).reduce((s, h) => s + h.weight, 0)).toBeCloseTo(1);
    expect((['木', '火', '水', '金', '土'] as const).map((w) => seasonState(w, '寅'))).toEqual(['旺', '相', '休', '囚', '死']);
  });
});

describe('喜用神', () => {
  it('申月甲木偏弱，喜水木', () => {
    const s = dayMasterStrength(baziChart(me));
    expect(s.level).toBe('偏弱');
    expect([...s.favorable].sort()).toEqual(['木', '水'].sort());
  });

  it('占比合计为 1，喜忌不重叠', () => {
    for (const p of people) {
      const s = dayMasterStrength(baziChart(p));
      expect(Object.values(s.share).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1);
      expect(s.favorable.length).toBeGreaterThan(0);
      expect(s.favorable.filter((w) => s.unfavorable.includes(w))).toEqual([]);
    }
  });
});

describe('潮汐', () => {
  it('默认前 7 天、当天、后 7 天', () => {
    const t = tideCurve(me, '2026-12-28');
    expect(t.days[0].date).toBe('2026-12-21');
    expect(t.days[14].date).toBe('2027-01-04');
    expect(t.today).toMatchObject({ date: '2026-12-28', offset: 0 });
    expect(t.days.find((d) => d.date === '2026-12-22')?.jieQi).toBe('冬至');
  });

  it('当日分值与每日运势一致', () => {
    for (const d of tideCurve(me, '2026-12-28').days) {
      expect(dailyFortune(me, d.date, { systems: ['bazi'] }).bazi?.scores.overall).toBe(d.score);
    }
  });

  it('同一天的潮位和阶段不随窗口变化', () => {
    const wide = tideCurve(me, '2026-12-28', { before: 20, after: 20 });
    const narrow = tideCurve(me, '2026-12-28', { before: 0, after: 0 });
    expect(narrow.today).toEqual(wide.today);
    expect(narrow.nextPeak).toBeNull();
  });

  it('拒绝无效范围', () => {
    expect(() => tideCurve(me, '2026-12-28', { before: -1 })).toThrow();
  });
});

describe('日运模型', () => {
  it('连续两天不会给出相同的分数和建议', () => {
    for (const p of people) {
      const chart = baziChart(p);
      const days = Array.from({ length: 30 }, (_, i) =>
        dailyFortune(p, `2027-01-${String(i + 1).padStart(2, '0')}`, { systems: ['bazi'], chart }).bazi!);
      for (let i = 1; i < days.length; i++) {
        expect(days[i].advice).not.toBe(days[i - 1].advice);
        expect(days[i].scores).not.toEqual(days[i - 1].scores);
      }
    }
  });

  it('整体分可由依据还原', () => {
    for (const p of people) {
      const b = dailyFortune(p, '2026-12-28', { systems: ['bazi'] }).bazi!;
      const sum = 60 + b.reasons.reduce((s, r) => s + r.delta, 0);
      expect(b.scores.overall).toBe(Math.max(5, Math.min(98, Math.round(sum))));
    }
  });
});

describe('人生 K 线', () => {
  it('每根蜡烛自洽，年线首尾相接，大运线由年线聚合', () => {
    for (const p of people) {
      const { decades } = lifeKline(p);
      expect(decades.length).toBe(8);
      const years = decades.flatMap((d) => d.years);
      years.forEach((y, i) => {
        expect(y.high).toBeGreaterThanOrEqual(Math.max(y.open, y.close));
        expect(y.low).toBeLessThanOrEqual(Math.min(y.open, y.close));
        expect(y.low).toBeGreaterThanOrEqual(0);
        expect(y.high).toBeLessThanOrEqual(100);
        if (i) {
          expect(y.year).toBe(years[i - 1].year + 1);
          expect(y.age).toBe(years[i - 1].age + 1);
          expect(y.open).toBe(years[i - 1].close);
        }
      });
      for (const d of decades) {
        expect(d.years).toHaveLength(10);
        expect([d.open, d.close]).toEqual([d.years[0].open, d.years[9].close]);
        expect(d.high).toBe(Math.max(...d.years.map((y) => y.high)));
        expect(d.low).toBe(Math.min(...d.years.map((y) => y.low)));
      }
    }
  });

  it('涨跌没有系统性偏向', () => {
    const years = people.flatMap((p) => lifeKline(p).decades.flatMap((d) => d.years));
    const up = years.filter((y) => y.close > y.open).length / years.length;
    expect(up).toBeGreaterThan(0.4);
    expect(up).toBeLessThan(0.6);
  });

  it('流年干支与虚岁对应', () => {
    const y = lifeKline(me).decades.flatMap((d) => d.years).find((x) => x.year === 2027);
    expect(y).toMatchObject({ ganZhi: '丁未', age: 32 });
  });

  it('均线', () => {
    const years = lifeKline(me).decades.flatMap((d) => d.years);
    expect(years[3].ma5).toBeNull();
    expect(years[4].ma5).toBeCloseTo(years.slice(0, 5).reduce((s, y) => s + y.close, 0) / 5, 0);
    expect(years[8].ma10).toBeNull();
    expect(years[9].ma10).not.toBeNull();
  });
});

describe('双人合盘', () => {
  it('交换两人顺序，分数和标签不变', () => {
    for (let i = 0; i < people.length; i++) {
      const [a, b] = [people[i], people[(i + 7) % people.length]];
      const [x, y] = [compatibility(a, b), compatibility(b, a)];
      expect([x.score, x.label, x.elements.score, x.dayPillar.score]).toEqual([y.score, y.label, y.elements.score, y.dayPillar.score]);
      expect(x.pitfalls.length).toBeGreaterThan(0);
    }
  });

  it('合冲写进结果，时辰未知时标明估算', () => {
    const r = compatibility(me, ta, { names: ['小林', '阿泽'] });
    expect(r.people.map((p) => p.dayPillar)).toEqual(['甲申', '丁亥']);
    expect(r.dayPillar.zhi).toEqual(['六害']);
    expect(r.elements.text).toContain('小林');
    expect(r.approximate).toBe(true);
  });

  it('日干五合', () => {
    // 甲子日与己丑日：甲己合、子丑合
    const find = (gz: string) => {
      for (let d = 1; d <= 60; d++) {
        const birth = new Date(Date.UTC(1990, 0, d)).toISOString().slice(0, 10);
        if (baziChart({ birth, gender: 'male' }).pillars.day.ganZhi === gz) return { birth, gender: 'male' as const };
      }
      throw new Error(gz);
    };
    const r = compatibility(find('甲子'), find('己丑'));
    expect(r.dayPillar).toMatchObject({ ganHe: true, zhi: ['六合'], score: 94 });
  });
});

describe('轻量默契', () => {
  it('只用月日，顺序无关', () => {
    const [x, y] = [compatibilityLite('08-15', '3-2'), compatibilityLite('03-02', '08-15')];
    expect(x.score).toBe(y.score);
    expect(x.people.map((p) => p.zodiac.name)).toEqual(['狮子座', '双鱼座']);
    expect(x.people.map((p) => p.solarTerm.name)).toEqual(['立秋', '雨水']);
  });

  it('节气边界与闰日', () => {
    expect(birthSolarTerm('01-01').name).toBe('冬至');
    expect(birthSolarTerm('01-05').name).toBe('小寒');
    expect(compatibilityLite('02-29', '12-31').people[0].zodiac.name).toBe('双鱼座');
    expect(() => compatibilityLite('02-30', '01-01')).toThrow();
    expect(() => compatibilityLite('1996-08-15', '01-01')).toThrow();
  });

  it('供小程序使用的文件里没有平台禁用词，也不引用八字模块', () => {
    for (const f of ['compat-lite.ts', 'data/solar-terms.ts', 'zodiac.ts']) {
      const src = readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
      expect(src.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/算命|测算|预测|吉凶|改运|转运|大师|八字|运势|缘分/);
      expect(src).not.toMatch(/from '\.\/(bazi|score|daily|ziwei|yijing)'|lunar-javascript/);
    }
  });
});

describe('三系同频', () => {
  it('类型、方向与标签一致', () => {
    for (const p of people.slice(0, 20)) {
      const chart = baziChart(p);
      for (let d = 1; d <= 28; d++) {
        const r = crossResonance(p, `2027-02-${String(d).padStart(2, '0')}`, { chart });
        const leans = r.signals.map((s) => s.lean);
        expect(r.type === '反差').toBe(leans.includes('进') && leans.includes('守'));
        expect(r.tension !== null).toBe(r.type === '反差');
      }
    }
  });

  it('默认用每日塔罗，也可传入自己抽的牌', () => {
    const day = dailyFortune(me, '2026-12-28');
    expect(crossResonance(me, '2026-12-28').signals[2].label).toContain(day.tarot!.card.name);
    const chariot = { position: '今日指引', card: TAROT_DECK[7], reversed: false, keywords: TAROT_DECK[7].upright };
    const r = crossResonance(me, '2026-12-28', { tarot: chariot });
    expect(r).toMatchObject({ type: '共振', direction: '进', tension: null });
  });
});

describe('黄历', () => {
  it('不需要出生信息', () => {
    const a = almanac('2026-12-28');
    expect(a).toMatchObject({ weekday: '星期一', lunarDate: '冬月二十', jieQi: null, wuHou: '麋角解' });
    expect(a.prevJieQi).toEqual({ name: '冬至', date: '2026-12-22', days: 6 });
    expect(a.nextJieQi).toEqual({ name: '小寒', date: '2027-01-05', days: 8 });
  });

  it('交节当天按日换月、换年，与日运一致', () => {
    const a = almanac('2027-02-04');
    expect(a.jieQi).toBe('立春');
    expect(a.ganZhi).toMatchObject({ year: '丁未', month: '壬寅' });
    expect(dailyFortune(me, '2027-02-04').dayGanZhi).toBe(`${a.ganZhi.year}年 ${a.ganZhi.month}月 ${a.ganZhi.day}日`);
  });
});

describe('塔罗选牌', () => {
  it('点哪张就是哪张', () => {
    const seed = 'fan';
    const at = (picks: number[]) => drawTarot({ spread: 'threeCard', seed, picks }).cards.map((c) => [c.card.id, c.reversed]);
    const [a, b, c] = at([5, 40, 77]);
    expect(at([77, 5, 40])).toEqual([c, a, b]);
    expect(at([0, 1, 2])).toEqual(drawTarot({ spread: 'threeCard', seed }).cards.map((x) => [x.card.id, x.reversed]));
  });

  it('拒绝重复、越界或数量不符', () => {
    for (const picks of [[1, 1, 2], [0, 1, 78], [0, 1], [0, 1, 1.5]]) {
      expect(() => drawTarot({ spread: 'threeCard', picks })).toThrow();
    }
    expect(() => drawTarot({ majorOnly: true, picks: [22] })).toThrow();
  });
});

describe('白话词典', () => {
  it('覆盖十神和紫微十四主星', () => {
    expect(Object.keys(TEN_GODS)).toHaveLength(10);
    expect(Object.keys(STARS)).toHaveLength(14);
    expect(GLOSSARY['七杀']).toBe(TEN_GODS['七杀'].plain);
    const z = ziweiChart(me);
    if (!z.available) throw new Error('应能排盘');
    for (const s of z.palaces.flatMap((p) => p.majorStars)) expect(STARS[s.name]).toBeTruthy();
  });
});
