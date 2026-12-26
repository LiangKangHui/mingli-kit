import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  baziChart, buildPrompt, castByCoins, castByTime, dailyFortune, drawTarot, ziweiChart, zodiacSign,
  SPREADS, type BirthProfile, type SpreadKey,
} from './index';

const profileShape = {
  birth: z.string().describe('公历出生时间（北京时间），YYYY-MM-DD HH:mm'),
  gender: z.enum(['male', 'female']),
  longitude: z.number().optional().describe('出生地经度，东经为正；提供后按真太阳时排盘'),
};

const json = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });

const server = new McpServer({ name: 'mingli-kit', version: '0.1.0' });

server.registerTool(
  'bazi_chart',
  { description: '八字排盘：四柱、十神、五行统计、大运', inputSchema: profileShape },
  async (p) => json(baziChart(p as BirthProfile)),
);

server.registerTool(
  'ziwei_chart',
  { description: '紫微斗数排盘：十二宫、主星、四化', inputSchema: profileShape },
  async (p) => json(ziweiChart(p as BirthProfile)),
);

server.registerTool(
  'zodiac_sign',
  { description: '根据公历生日判断太阳星座', inputSchema: { date: z.string().describe('YYYY-MM-DD') } },
  async ({ date }) => json(zodiacSign(date)),
);

server.registerTool(
  'daily_fortune',
  {
    description: '某人某天的每日运势：黄历宜忌、八字日运评分、星座、每日塔罗、每日一卦',
    inputSchema: {
      ...profileShape,
      date: z.string().describe('YYYY-MM-DD'),
      systems: z.array(z.enum(['bazi', 'zodiac', 'tarot', 'yijing'])).optional(),
    },
  },
  async ({ date, systems, ...p }) => json(dailyFortune(p as BirthProfile, date, { systems })),
);

server.registerTool(
  'cast_hexagram',
  {
    description: '周易起卦：coins 为金钱卦（六爻），time 为梅花易数时间起卦。返回本卦、动爻、变卦',
    inputSchema: {
      method: z.enum(['coins', 'time']).default('coins'),
      datetime: z.string().optional().describe('time 起卦用的时间，YYYY-MM-DD HH:mm'),
      question: z.string().optional(),
    },
  },
  async ({ method, datetime, question }) => {
    if (method === 'time') {
      if (!datetime) throw new Error('time 起卦需要 datetime');
      return json(castByTime(datetime, question));
    }
    return json(castByCoins({ question }));
  },
);

server.registerTool(
  'draw_tarot',
  {
    description: `塔罗抽牌。牌阵：${Object.entries(SPREADS).map(([k, v]) => `${k}=${v.name}`).join('，')}`,
    inputSchema: {
      spread: z.enum(Object.keys(SPREADS) as [SpreadKey, ...SpreadKey[]]).default('single'),
      question: z.string().optional(),
    },
  },
  async ({ spread, question }) => json(drawTarot({ spread, question })),
);

server.registerTool(
  'interpretation_prompt',
  {
    description: '把上面任一工具的结果包装成给大模型的解读提示词（system + user）',
    inputSchema: {
      kind: z.enum(['natal', 'daily', 'divination', 'tarot']),
      data: z.any(),
      question: z.string().optional(),
    },
  },
  async (args) => json(buildPrompt(args)),
);

await server.connect(new StdioServerTransport());
