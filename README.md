# mingli-kit

[![CI](https://github.com/LiangKangHui/mingli-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/LiangKangHui/mingli-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**命理计算引擎**：八字、紫微斗数、周易六爻、星座、塔罗与每日运势，一套接口全部搞定。
附带 **AI 解读提示词模版** 和 **MCP 服务**，让 Claude、Codex、ChatGPT 等 AI 助手可以直接调用排盘。

[English](#english)

## 为什么做这个

用大模型做命理应用时，最常见的问题是 **让模型自己去「算」**。干支历法、节气交接、真太阳时都是精确计算，模型很容易算错，还会编出不存在的星曜和卦象。

mingli-kit 的思路是分工：

```
出生信息 ──► mingli-kit（确定性计算：排盘 / 起卦 / 抽牌）──► 结构化 JSON ──► 大模型（只负责解读成文字）
```

- 同样的输入永远得到同样的盘面，可以写测试、可以复现。
- 模型拿到的是算好的数据和约束好的提示词，不会凭空编造。
- 一个人一天的运势结果固定（以出生信息 + 日期为种子），反复打开不会变。

## 功能

| 模块 | 内容 |
|---|---|
| 八字 | 四柱、纳音、十神、藏干、五行统计与缺失、大运；可按出生地经度做 **真太阳时** 校正 |
| 紫微斗数 | 十二宫、主星与亮度、四化、命主身主、五行局（基于 [iztro](https://github.com/SylarLong/iztro)） |
| 周易 | 六十四卦数据；**金钱卦**（六爻）与 **梅花易数时间起卦**；动爻、变卦 |
| 塔罗 | 78 张牌，单张 / 过去现在未来 / 二选一 三种牌阵，正逆位 |
| 星座 | 太阳星座与特质 |
| 每日运势 | 黄历宜忌、八字日运（十神 + 五维评分 + 冲合提醒 + 幸运色与数字）、每日塔罗、每日一卦 |
| AI 解读 | 生成 system / user 提示词，规定模型只依据数据解读、不做绝对化断言、附免责声明 |
| MCP 服务 | `mingli-mcp`，7 个工具，接入任意支持 MCP 的 AI 客户端 |

## 安装

目前从 GitHub Release 安装（暂未发布到 npm 官方仓库）：

```bash
npm install https://github.com/LiangKangHui/mingli-kit/releases/download/v0.1.0/mingli-kit-0.1.0.tgz
```

也可以直接装 GitHub 上的最新代码（需要 Node.js 22+，安装时会自动构建）：

```bash
npm install github:LiangKangHui/mingli-kit
```

## 快速上手

```ts
import { baziChart, ziweiChart, dailyFortune, castByCoins, drawTarot, buildPrompt } from 'mingli-kit';

const me = { birth: '1990-05-17 08:30', gender: 'male', longitude: 113.26 } as const;

// 八字
const bazi = baziChart(me);
bazi.pillars;      // { year: 庚午, month: 辛巳, day: 壬午, hour: 甲辰 ... }
bazi.wuxingCount;  // { 木: 1, 火: 3, 土: 1, 金: 2, 水: 1 }

// 紫微斗数
const ziwei = ziweiChart(me);

// 每日运势（可只选部分体系）
const today = dailyFortune(me, '2026-12-26', { systems: ['bazi', 'tarot'] });
today.bazi?.tenGod;   // 食神
today.bazi?.scores;   // { overall: 72, career: 68, wealth: 66, love: 74, health: 70 }

// 起卦、抽牌（传 seed 可复现）
const gua = castByCoins({ question: '这次换工作顺利吗？' });
const tarot = drawTarot({ spread: 'threeCard' });

// 交给任意大模型解读
const { system, user } = buildPrompt({ kind: 'daily', data: today });
```

## 在 AI 助手里使用（MCP）

```json
{
  "mcpServers": {
    "mingli": { "command": "npx", "args": ["-y", "-p", "https://github.com/LiangKangHui/mingli-kit/releases/download/v0.1.0/mingli-kit-0.1.0.tgz", "mingli-mcp"] }
  }
}
```

提供的工具：`bazi_chart`、`ziwei_chart`、`zodiac_sign`、`daily_fortune`、`cast_hexagram`、`draw_tarot`、`interpretation_prompt`。

## 计算说明

- **时间**：输入为北京时间。提供 `longitude` 时按「经度差 × 4 分钟 + 均时差」换算真太阳时。
- **子时**：采用晚子时（23:00 后日柱仍算当天），与多数排盘软件一致。
- **每日运势评分**：当前为简化模型，只看当日天干与日主的生克关系和日支冲合，**不判断喜用神**，用于展示倾向而非吉凶定论。
- **梅花易数**：上卦 =（年支数 + 农历月 + 农历日）mod 8，下卦再加时支数，动爻 = 下卦之和 mod 6。

## 路线图

- [ ] 喜用神判断，让日运评分更准确
- [ ] 六爻纳甲装卦：六亲、六神、世应
- [ ] 西洋星盘：上升、月亮及行星落座（星历表）
- [ ] 流年、流月运势
- [ ] 英文输出
- [ ] 更多塔罗牌阵与完整牌义

## 声明

本项目用于传统文化研究与娱乐，计算结果仅供参考。请勿用于封建迷信活动或诱导消费。

## 许可证

[MIT](LICENSE) © LiangKangHui

---

## English

**mingli-kit** is a deterministic engine for Chinese metaphysics and divination — BaZi (Four Pillars), Zi Wei Dou Shu, I Ching hexagram casting, Tarot and Western sun signs — plus a daily-fortune generator, LLM prompt templates, and an MCP server.

The idea: let code do the exact calendar math (stems & branches, solar terms, true solar time) and let the LLM only *interpret* the structured result. Same input → same chart, so results are testable and the model cannot hallucinate stars or hexagrams.

```bash
npm install https://github.com/LiangKangHui/mingli-kit/releases/download/v0.1.0/mingli-kit-0.1.0.tgz
```

```ts
import { baziChart, dailyFortune } from 'mingli-kit';
const chart = baziChart({ birth: '1990-05-17 08:30', gender: 'male' });
const today = dailyFortune({ birth: '1990-05-17 08:30', gender: 'male' }, '2026-12-26');
```

Run as an MCP server: `npx -y -p <release tarball url> mingli-mcp`. MIT licensed.
