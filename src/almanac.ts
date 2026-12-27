import LunarJS from 'lunar-javascript';
import { formatDate, parseDateTime } from './time';

const { Solar } = LunarJS;

export interface JieQiInfo {
  name: string;
  /** 交节日期 YYYY-MM-DD */
  date: string;
  /** 与查询日相差的天数：上一个节气为已过天数，下一个为剩余天数 */
  days: number;
}

export interface Almanac {
  date: string;
  /** 星期几，如 `星期一` */
  weekday: string;
  lunarDate: string;
  shengXiao: string;
  ganZhi: { year: string; month: string; day: string };
  /** 黄历宜忌 */
  yi: string[];
  ji: string[];
  /** 当天正好交节气时的节气名 */
  jieQi: string | null;
  /** 当前所处节气（当天交节时即为当天） */
  prevJieQi: JieQiInfo;
  nextJieQi: JieQiInfo;
  /** 七十二候，如 `蚯蚓结` */
  wuHou: string;
}

/** 独立黄历与节气，不需要出生信息。节气与换月、换年都按日期计，不细分到时刻 */
export function almanac(date: string): Almanac {
  const t = parseDateTime(date);
  const solar = Solar.fromYmd(t.year, t.month, t.day);
  const lunar = solar.getLunar();
  const info = (jq: any): JieQiInfo => {
    const s = jq.getSolar();
    const ymd = { year: s.getYear(), month: s.getMonth(), day: s.getDay() };
    const diff = Date.UTC(ymd.year, ymd.month - 1, ymd.day) - Date.UTC(t.year, t.month - 1, t.day);
    return { name: jq.getName(), date: formatDate(ymd), days: Math.abs(Math.round(diff / 86400000)) };
  };
  return {
    date: formatDate(t),
    weekday: `星期${solar.getWeekInChinese()}`,
    lunarDate: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    shengXiao: lunar.getYearShengXiaoByLiChun(),
    ganZhi: { year: lunar.getYearInGanZhiByLiChun(), month: lunar.getMonthInGanZhi(), day: lunar.getDayInGanZhi() },
    yi: lunar.getDayYi(),
    ji: lunar.getDayJi(),
    jieQi: lunar.getJieQi() || null,
    prevJieQi: info(lunar.getPrevJieQi(true)),
    nextJieQi: info(lunar.getNextJieQi(true)),
    wuHou: lunar.getWuHou(),
  };
}
